// Cloudflare Pages middleware: per-request CSP nonce for the static export.
//
// The Next.js static export inlines its bootstrap/RSC payload scripts, so the
// static CSP in apps/web/public/_headers has to allow 'unsafe-inline'. This
// middleware gives every HTML response a fresh nonce: every <script> tag is
// stamped with nonce="…" and script-src is rewritten to
//   'nonce-<nonce>' 'self' <original host allowlist> 'wasm-unsafe-eval'
// (dropping only 'unsafe-inline'), so an injected inline script cannot run.
// 'strict-dynamic' is deliberately NOT used: Next's app bootstrap creates the
// chunk <script> elements from a promise callback where strict-dynamic drops
// the trust chain and blocks the same-origin chunks.
//
// Deployed automatically with `wrangler pages deploy apps/web/out/` when run
// from the repository root (Wrangler picks up ./functions from the cwd).
import {
  FOREIGN_TRAVEL_ARTICLES,
  FOREIGN_TRAVEL_COUNTRIES,
  FOREIGN_TRAVEL_HOTELS,
  FOREIGN_TRAVEL_PLACES
} from './_legacy-travel-redirects.js';

const LEGACY_COUNTRIES = new Set(FOREIGN_TRAVEL_COUNTRIES);
const LEGACY_PLACES = new Set(FOREIGN_TRAVEL_PLACES);
const LEGACY_HOTELS = new Set(FOREIGN_TRAVEL_HOTELS);
const LEGACY_ARTICLES = new Set(FOREIGN_TRAVEL_ARTICLES);
const TRAVEL_LOCALES = [
  ['', '/travel/'],
  ['/en', '/en/travel/'],
  ['/ms', '/ms/travel/']
];

/**
 * Retired outbound Travel pages send visitors to the matching Malaysia-only
 * Travel home with a 301 (better for SEO than returning 404).
 */
function legacyTravelRedirect(pathname) {
  for (const [prefix, target] of TRAVEL_LOCALES) {
    if (prefix && !pathname.startsWith(prefix + '/')) continue;
    const stem = prefix ? pathname.slice(prefix.length) : pathname;
    const segments = stem.split('/').filter(Boolean);
    const [section, slug] = segments;
    if (!slug) continue;
    if (
      ((section === 'destinations' || section === 'offers') && LEGACY_COUNTRIES.has(slug)) ||
      (section === 'places' && LEGACY_PLACES.has(slug)) ||
      (section === 'hotels' && LEGACY_HOTELS.has(slug)) ||
      (section === 'blog' && LEGACY_ARTICLES.has(slug))
    ) {
      return target;
    }
  }
  return null;
}

function cspWithNonce(csp, nonce) {
  const directives = String(csp || '')
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);

  let sawScriptSrc = false;
  const rewritten = directives.map((directive) => {
    const parts = directive.split(/\s+/);
    const name = parts[0].toLowerCase();
    if (name !== 'script-src' && name !== 'script-src-elem') return directive;
    if (name === 'script-src') sawScriptSrc = true;
    const kept = parts
      .slice(1)
      .filter((token) => token !== "'unsafe-inline'" && !/^'nonce-/i.test(token));
    return [parts[0], ...kept, "'nonce-" + nonce + "'"].join(' ');
  });

  if (!sawScriptSrc) {
    rewritten.push("script-src 'self' 'nonce-" + nonce + "'");
  }
  return rewritten.join('; ') + ';';
}

// The URL-rewrite rules for the eCommerce root run at the edge before Pages
// sees the request. Those rules append `__alyafie_root=1` to the internal
// query string so this middleware can still emit the correct canonical /
// og:url / hreflang for non-JS crawlers when the browser is on `/`.
const ROOT_PATHS = new Set(['/', '/en/', '/ms/']);
const ROOT_ALTERNATES = { ar: '/', en: '/en/', ms: '/ms/', 'x-default': '/' };
const ROOT_BY_REWRITTEN_PATH = {
  '/ecommerce/': '/',
  '/en/ecommerce/': '/en/',
  '/ms/ecommerce/': '/ms/'
};

function withRootCanonical(html, pathname, origin) {
  if (!ROOT_PATHS.has(pathname)) return html;
  const canonical = origin + pathname;
  let out = html.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/i, (tag) =>
    /href=/i.test(tag)
      ? tag.replace(/href=["'][^"']*["']/i, 'href="' + canonical + '"')
      : tag.replace(/>$/, ' href="' + canonical + '">')
  );
  out = out.replace(/<meta\b[^>]*property=["']og:url["'][^>]*>/i, (tag) =>
    /content=/i.test(tag)
      ? tag.replace(/content=["'][^"']*["']/i, 'content="' + canonical + '"')
      : tag
  );
  out = out.replace(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi, (tag) => {
    const match = tag.match(/hreflang=["']([^"']+)["']/i);
    const alt = match ? ROOT_ALTERNATES[match[1].toLowerCase()] : '';
    return alt ? tag.replace(/href=["'][^"']*["']/i, 'href="' + origin + alt + '"') : tag;
  });
  return out;
}

export async function onRequest(context) {
  const requestUrl = new globalThis.URL(context.request.url);
  const legacyTarget = legacyTravelRedirect(requestUrl.pathname);
  if (legacyTarget) return Response.redirect(requestUrl.origin + legacyTarget, 301);
  const response = await context.next();
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('text/html')) return response;

  const nonce = crypto.randomUUID().replace(/-/g, '');
  const rootPath =
    requestUrl.searchParams.get('__alyafie_root') === '1'
      ? ROOT_BY_REWRITTEN_PATH[requestUrl.pathname] || ''
      : '';
  // Add the nonce to every script tag: inline bootstrap scripts need it to
  // run, and external script tags need it because 'strict-dynamic' ignores
  // host allowlists.
  const html = withRootCanonical(
    (await response.text()).replace(/<script\b/gi, '<script nonce="' + nonce + '"'),
    rootPath,
    requestUrl.origin
  );

  const headers = new Headers(response.headers);
  const csp = headers.get('Content-Security-Policy');
  if (csp) headers.set('Content-Security-Policy', cspWithNonce(csp, nonce));
  // A per-request nonce must never be served from an edge cache.
  headers.set('Cache-Control', 'private, no-store');

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
