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

export async function onRequest(context) {
  const response = await context.next();
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('text/html')) return response;

  const nonce = crypto.randomUUID().replace(/-/g, '');
  // Add the nonce to every script tag: inline bootstrap scripts need it to
  // run, and external script tags need it because 'strict-dynamic' ignores
  // host allowlists.
  const html = (await response.text()).replace(/<script\b/gi, '<script nonce="' + nonce + '"');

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
