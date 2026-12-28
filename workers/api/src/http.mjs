// HTTP, CORS, cookie, IP and request-body helpers for the API Worker.
// Extracted from worker.mjs so the request-handling file stays readable.

// ---------- Helpers ----------

// Baseline headers for every JSON response. Sensitive endpoints opt into
// caching explicitly (public catalogue) with a matching Cache-Control header.
export const JSON_BASE_HEADERS = {
  'Content-Type': 'application/json',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store'
};

export function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({}, JSON_BASE_HEADERS, headers)
  });
}

export function clientIP(request) {
  const cf = request.headers.get('cf-connecting-ip');
  if (cf) return cf.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    // The last hop is the one appended by the closest proxy; earlier entries
    // are client-controlled and must not be trusted for rate limiting.
    const parts = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return 'unknown';
}

/** Profile photo URLs must be plain https links (never javascript:/data:). */
export function validPhotoUrl(value) {
  try {
    return new URL(String(value)).protocol === 'https:';
  } catch {
    return false;
  }
}

// ---------- Admin IP allowlist (opt-in) ----------
// Entries: exact IPv4/IPv6, or IPv4 CIDR (e.g. 203.0.113.0/24). Empty = allow all.

export function ipv4ToInt(ip) {
  const parts = String(ip).split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => parseInt(p, 10));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return ((nums[0] << 24) >>> 0) + (nums[1] << 16) + (nums[2] << 8) + nums[3];
}

export function ipMatchesEntry(ip, entry) {
  const e = String(entry).trim();
  if (!e) return false;
  if (e === ip) return true;
  if (!e.includes('/')) return false;
  const [range, bitsRaw] = e.split('/');
  const bits = parseInt(bitsRaw, 10);
  if (!range || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const ipInt = ipv4ToInt(ip);
  const rangeInt = ipv4ToInt(range);
  if (ipInt === null || rangeInt === null) return false;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
}

export function ipAllowed(ip, listRaw) {
  const entries = String(listRaw || '')
    .split(/[\s,]+/)
    .filter(Boolean);
  if (!entries.length) return true;
  return entries.some((e) => ipMatchesEntry(ip, e));
}

export function cors(allowedOrigin) {
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT',
    'Access-Control-Allow-Headers': 'Content-Type, Stripe-Signature, Authorization',
    // Admin/customer sessions ride on HttpOnly cookies, so the allowlisted
    // origin must be allowed to send credentials.
    'Access-Control-Allow-Credentials': 'true',
    // The allowed origin is echoed from the request, so shared caches must
    // key on Origin to avoid serving one origin's CORS headers to another.
    Vary: 'Origin'
  };
}

// ---------- Admin session cookie ----------

export const ADMIN_SESSION_COOKIE = 'ns_admin_session';

export function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of String(header).split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return '';
}

/**
 * Admin session token: the HttpOnly cookie is the primary transport (never
 * readable by page scripts). A Bearer header is still accepted for API
 * clients and tests.
 */
export function adminTokenFromRequest(request) {
  const auth = request.headers.get('authorization') || '';
  const bearer = auth.replace(/^Bearer\s/i, '').trim();
  if (bearer) return bearer;
  return readCookie(request, ADMIN_SESSION_COOKIE);
}

export function adminSessionCookie(token, maxAgeSeconds) {
  return (
    ADMIN_SESSION_COOKIE +
    '=' +
    token +
    '; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=' +
    maxAgeSeconds
  );
}

/** Browser origins allowed to call the API (comma-separated env, with defaults). */
export function allowedOrigins(env) {
  const raw =
    typeof env.ALLOWED_ORIGIN !== 'undefined' && env.ALLOWED_ORIGIN
      ? env.ALLOWED_ORIGIN
      : 'https://alyafie.my,https://www.alyafie.my,https://medical.alyafie.my,https://ventures.alyafie.my,https://venture.alyafie.my,https://ecommerce.alyafie.my';
  return String(raw)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/** Echo the request Origin when it is allowlisted; otherwise the primary origin. */
export function corsOriginFor(request, origins) {
  const origin = request.headers.get('origin') || '';
  return origins.includes(origin) ? origin : origins[0] || 'https://alyafie.my';
}

// Hard cap for JSON/form request bodies (1 MiB). Multipart uploads use their
// own per-route size limits.
export const MAX_REQUEST_BYTES = 1024 * 1024;

/**
 * fetch() with a hard timeout so a hung upstream (Stripe, Resend, Turnstile,
 * GraphQL…) cannot pin a Worker invocation until the platform kills it.
 */
export function fetchT(url, init = {}, timeoutMs = 10000) {
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(timeoutMs)
      : undefined;
  return fetch(url, signal ? Object.assign({}, init, { signal }) : init);
}

export async function readBody(request) {
  const ct = request.headers.get('content-type') || '';
  try {
    if (ct.includes('application/json')) {
      const raw = await request.text();
      if (raw.length > MAX_REQUEST_BYTES) return {};
      return raw ? JSON.parse(raw) : {};
    }
    if (ct.includes('form-urlencoded')) {
      const raw = await request.text();
      if (raw.length > MAX_REQUEST_BYTES) return {};
      const form = new URLSearchParams(raw);
      const obj = {};
      for (const [k, v] of form) obj[k] = v;
      return obj;
    }
  } catch {
    /* malformed or empty body – treat as empty so routes answer 400, not 500 */
  }
  return {};
}
