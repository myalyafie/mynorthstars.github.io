// Build-time environment validation for apps/web.
// Ensures required configuration is present before the Next.js build runs.
// Missing required vars cause the build to fail fast instead of silently
// degrading at runtime.
import { readFileSync } from 'node:fs';

const ENV_FILE = 'apps/web/.env.local';
const REQUIRED = [];
const OPTIONAL = [
  'NEXT_PUBLIC_API_BASE_URL',
  'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
  'NEXT_PUBLIC_CF_ACCESS_LOGIN_URL'
];

let missing = [];

try {
  const envText = readFileSync(ENV_FILE, 'utf8');
  const env = {};
  for (const line of envText.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match) env[match[1]] = match[2].replace(/^"|"$|^'|'$/g, '');
  }

  for (const key of REQUIRED) {
    if (!env[key] && !process.env[key]) missing.push(key);
  }
  for (const key of OPTIONAL) {
    if (!env[key] && !process.env[key]) {
      console.warn(`[validate-env] optional ${key} not set (build will continue)`);
    }
  }
} catch {
  // .env.local may not exist yet – fall back to process.env only.
  for (const key of REQUIRED) {
    if (!process.env[key]) missing.push(key);
  }
}

if (missing.length) {
  console.error('[validate-env] Missing required environment variables:');
  for (const key of missing) console.error(`  - ${key}`);
  console.error(`Copy apps/web/.env.example to apps/web/.env.local and fill in the values.`);
  process.exit(1);
}

console.log('[validate-env] Environment variables OK.');
