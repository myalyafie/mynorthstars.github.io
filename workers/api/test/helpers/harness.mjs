// Test harness for the API Worker.
//
// The Worker is deployed in the classic service-worker format
// (`addEventListener('fetch', …)`), so there is no module to import.
// This harness runs its real source in a VM context with mocked
// Cloudflare bindings (KV, secrets, fetch) – no network, no wrangler.
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

import * as brevoOtpModule from '../../src/brevo-otp.mjs';

const WORKER_SOURCE = new URL('../../src/worker.mjs', import.meta.url);
const SEED_SOURCE = new URL('../../src/heritageSeed.mjs', import.meta.url);
const SCHEMA_SOURCE = new URL('../../src/schema.mjs', import.meta.url);
const HTTP_SOURCE = new URL('../../src/http.mjs', import.meta.url);
const SHARED_SOURCE = new URL('../../src/shared.mjs', import.meta.url);
const REPORT_SOURCE = new URL('../../src/analytics-report.mjs', import.meta.url);

export function createMockKV(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    store,
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async put(key, value) {
      store.set(key, String(value));
    },
    async delete(key) {
      store.delete(key);
    },
    async list({ prefix = '' } = {}) {
      return {
        keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })),
        list_complete: true
      };
    }
  };
}

export async function loadWorker({ kv = createMockKV(), bindings = {}, fetchMock } = {}) {
  // The Worker is an ES module (`export default { fetch, scheduled }`), but a VM
  // context runs plain scripts – swap the export for a global and read it back.
  // The heritage seed is a separate ES module: it is evaluated first and the
  // worker's import line is dropped (wrangler bundles it normally).
  // Every local module is evaluated into the same VM context: static imports
  // are stripped (the names become shared globals) and `export` is removed.
  const stripModule = (src) =>
    src
      .replace(/^import\b[\s\S]*?;\s*$/gm, '')
      .replace(/^export (async function |function |const |let |var )/gm, '$1');
  const source = stripModule(await readFile(WORKER_SOURCE, 'utf8'))
    .replace(/await import\('\.\/brevo-otp\.mjs'\)/g, '__brevoOtpModule')
    .replace(/^export default/m, 'var __workerModule =');
  const httpSource = stripModule(await readFile(HTTP_SOURCE, 'utf8'));
  const sharedSource = stripModule(await readFile(SHARED_SOURCE, 'utf8'));
  const reportSource = stripModule(await readFile(REPORT_SOURCE, 'utf8'));
  const seedSource = stripModule(await readFile(SEED_SOURCE, 'utf8'));
  const schemaSource = stripModule(await readFile(SCHEMA_SOURCE, 'utf8'));

  const sandbox = {
    console,
    URL,
    URLSearchParams,
    Response,
    Headers,
    TextEncoder,
    TextDecoder,
    crypto: globalThis.crypto,
    ORDERS: kv,
    __brevoOtpModule: brevoOtpModule,
    fetch:
      fetchMock ||
      (async () => {
        throw new Error('unexpected fetch call');
      }),
    ...bindings
  };
  sandbox.globalThis = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(httpSource, context, { filename: 'http.mjs' });
  vm.runInContext(sharedSource, context, { filename: 'shared.mjs' });
  vm.runInContext(reportSource, context, { filename: 'analytics-report.mjs' });
  vm.runInContext(schemaSource, context, { filename: 'schema.mjs' });
  vm.runInContext(seedSource, context, { filename: 'heritageSeed.mjs' });
  // The lazy Brevo import is swapped for the imported module above, so the
  // harness never depends on experimental VM module loading.
  vm.runInContext(source, context, { filename: 'worker.mjs' });

  const workerModule = context.__workerModule;
  const handlers = {};
  if (workerModule?.fetch) handlers.fetch = workerModule.fetch;
  if (workerModule?.scheduled) handlers.scheduled = workerModule.scheduled;

  const env = { ORDERS: kv, ...bindings };

  async function dispatch(request) {
    return handlers.fetch(request, env, {
      waitUntil() {},
      passThroughOnException() {}
    });
  }

  return { handlers, dispatch, kv, env, context };
}

export function makeRequest(path, init = {}, cf = { country: 'MY' }) {
  const body = init.body;
  return {
    url: 'https://northstars.my' + path,
    method: (init.method || 'GET').toUpperCase(),
    headers: new Headers(init.headers || {}),
    cf,
    async text() {
      return typeof body === 'string' ? body : '';
    },
    async json() {
      return JSON.parse(typeof body === 'string' ? body : '{}');
    },
    async formData() {
      return init.formData || new FormData();
    }
  };
}

export async function stripeSignature(payload, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(timestamp + '.' + payload)
  );
  const hex = [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `t=${timestamp},v1=${hex}`;
}
