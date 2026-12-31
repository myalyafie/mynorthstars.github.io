#!/usr/bin/env node
// Repairs the corrupted `names` section of KV config:price_map (mojibake from the
// legacy PowerShell script) and keeps the prices that are live in KV.
//
// The names become the Stripe Checkout line-item product names (worker.mjs
// /api/checkout), so they must be clean Arabic — rebuilt from the Travel
// catalogue (`apps/web/src/catalogue/index.ts`), the single source of truth.
//
// Usage (Cloudflare credentials from env — never commit them):
//   $env:CLOUDFLARE_EMAIL = '...'; $env:CLOUDFLARE_API_KEY = '...'
//   node scripts/repair-price-map.mjs            # repair KV + rewrite price_map.json
//   node scripts/repair-price-map.mjs --dry-run  # show the change, write nothing
//
// Nothing secret is printed.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const KV_NAMESPACE = '99b19ad8234842c2a142a0f3a4e07624';
const ACCOUNT_ID = '8b68b0bca686504f41c713b6a7f5fed0';
const KEY = 'config:price_map';
const API = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/storage/kv/namespaces/${KV_NAMESPACE}/values/${KEY}`;

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');

if (args.has('--help')) {
  console.log(
    'Usage: node scripts/repair-price-map.mjs [--dry-run]\n' +
      'Requires CLOUDFLARE_EMAIL and CLOUDFLARE_API_KEY (Global API key — never printed).'
  );
  process.exit(0);
}

const email = process.env.CLOUDFLARE_EMAIL || '';
const apiKey = process.env.CLOUDFLARE_API_KEY || '';
if (!dryRun && (!email || !apiKey)) {
  console.error('Error: set CLOUDFLARE_EMAIL and CLOUDFLARE_API_KEY (or pass --dry-run).');
  process.exit(1);
}

const { COUNTRIES, PACKAGES, SERVICES } = await import('../apps/web/src/catalogue/index.ts');

/** Country key → Arabic label (COUNTRIES in the catalogue). */
const countryLabel = Object.fromEntries(COUNTRIES.map((c) => [c.key, c.label]));

const SERVICE_PREFIX = 'خدمات إضافية';

/** Clean names map, keyed by catalogue product id. */
const cleanNames = {};
for (const p of PACKAGES) {
  cleanNames[p.id] = `${countryLabel[p.country] || p.country} · ${p.title}`;
}
for (const s of SERVICES) {
  cleanNames[s.id] = `${SERVICE_PREFIX} · ${s.title}`;
}

async function fetchKv() {
  const res = await fetch(API, {
    headers: { 'X-Auth-Email': email, 'X-Auth-Key': apiKey }
  });
  if (!res.ok) throw new Error(`KV read failed: HTTP ${res.status}`);
  return res.text();
}

const repoFile = join(ROOT, 'price_map.json');
const kvText = dryRun
  ? (console.log('dry-run: reading the committed price_map.json instead of KV.'),
    readFileSync(repoFile, 'utf8'))
  : await fetchKv();

const map = JSON.parse(kvText);
const names = {};
const unknown = [];
for (const id of Object.keys(map.packages || {})) {
  if (cleanNames[id]) names[id] = cleanNames[id];
  else unknown.push(id);
}
// Keep any pre-existing name for ids not in the catalogue (never blank them).
for (const [id, name] of Object.entries(map.names || {})) {
  if (!names[id] && !unknown.includes(id) && typeof name === 'string' && name) names[id] = name;
}

if (unknown.length) console.log('No catalogue entry for:', unknown.join(', '));

map.names = names;
const out = JSON.stringify(map);

if (dryRun) {
  for (const id of ['malaysia-0', 'malaysia-8', 'services-0', 'turkey-0']) {
    console.log(`${id}: ${names[id] || '(none)'}`);
  }
  console.log(`names count: ${Object.keys(names).length}`);
  process.exit(0);
}

const put = await fetch(API, {
  method: 'PUT',
  headers: {
    'X-Auth-Email': email,
    'X-Auth-Key': apiKey,
    'Content-Type': 'application/json'
  },
  body: out
});
if (!put.ok) {
  console.error(`KV write failed: HTTP ${put.status}`);
  process.exit(1);
}
console.log(`KV ${KEY} updated (${Object.keys(names).length} names).`);

writeFileSync(repoFile, JSON.stringify(map, null, 2) + '\n', 'utf8');
console.log('price_map.json rewritten.');
