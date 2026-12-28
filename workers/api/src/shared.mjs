// Shared business/reporting helpers: per-business mailboxes, report groups,
// business path scoping and KV list pagination.

// ---------- Email architecture ----------
// Each business owns its own info/sales/contact mailbox so staff only see mail
// for the business they belong to. group@ is the parent inbox for shared mail
// and automated reports. Mirrors @northstars/branding on the website side.
export const DEFAULT_EMAIL_DOMAIN = 'northstars.my';
export const EMAIL_DOMAIN = DEFAULT_EMAIL_DOMAIN;

/** Email domain at runtime: EMAIL_DOMAIN var/secret, else northstars.my. */
export function emailDomain(env) {
  const configured = env && env.EMAIL_DOMAIN ? String(env.EMAIL_DOMAIN).trim() : '';
  return configured || DEFAULT_EMAIL_DOMAIN;
}

export const BUSINESS_EMAILS = {
  group: { info: 'group', sales: 'group', contact: 'contact' },
  travel: { info: 't.info', sales: 't.sales', contact: 't.contact' },
  medical: { info: 'm.info', sales: 'm.sales', contact: 'm.contact' },
  ecommerce: { info: 'e.info', sales: 'e.sales', contact: 'e.contact' },
  ventures: { info: 'v.info', sales: 'v.sales', contact: 'v.contact' }
};

export function businessEmail(business, kind = 'info', domain = EMAIL_DOMAIN) {
  const mailboxes = BUSINESS_EMAILS[business] || BUSINESS_EMAILS.group;
  return (mailboxes[kind] || mailboxes.info) + '@' + domain;
}

/** Per-request email address using the configured domain. */
export function businessEmailFor(env, business, kind = 'info') {
  return businessEmail(business, kind, emailDomain(env));
}

export function groupEmailFor(env) {
  return businessEmailFor(env, 'group', 'info');
}

export const GROUP_EMAIL = businessEmail('group', 'info');

export const SENDER_NAMES = {
  group: 'Alyafie Group',
  travel: 'Alyafie Travel',
  medical: 'Al-Gharamah Medical Tourism',
  ecommerce: 'Alyafie eCommerce',
  ventures: 'Alyafie Ventures'
};

/** From header for a business mailbox, e.g. "Alyafie Travel <t.info@northstars.my>". */
export async function senderFor(env, ORDERS, business = 'group', kind = 'info') {
  const envOverride = env['EMAIL_FROM_' + business.toUpperCase()];
  if (envOverride) return envOverride;
  const kvOverride = await ORDERS.get('config:email_from_' + business);
  if (kvOverride) return kvOverride;
  if (business === 'group' && env.EMAIL_FROM) return env.EMAIL_FROM;
  return SENDER_NAMES[business] + ' <' + businessEmailFor(env, business, kind) + '>';
}

// ---------- Daily analytics report groups ----------
// Each group receives its own daily report. `group` (Alyafie Group) gets the
// full group-wide report; every business gets a filtered report that only
// contains pages and activity that belong to it.
export const REPORT_GROUPS = {
  group: { name: 'Alyafie Group' },
  travel: { name: 'Alyafie Travel' },
  ecommerce: { name: 'Alyafie eCommerce' },
  ventures: { name: 'Alyafie Ventures' },
  medical: { name: 'Al-Gharamah Medical Tourism' }
};
export const REPORT_GROUP_KEYS = ['group', 'travel', 'ecommerce', 'ventures', 'medical'];

/** Normalise and validate a report group key (empty string when unknown). */
export function reportGroupKey(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase();
  return Object.hasOwn(REPORT_GROUPS, key) ? key : '';
}

// Default recipients, seeded once into report_recipients. Super admins manage
// the live lists from the admin panel; removing every address stops delivery.
export const REPORT_RECIPIENT_LOCALS = {
  group: 'group',
  travel: 'travel',
  ecommerce: 'ecommerce',
  ventures: 'ventures',
  medical: 'medical'
};

export const DEFAULT_REPORT_RECIPIENTS = Object.fromEntries(
  Object.entries(REPORT_RECIPIENT_LOCALS).map(([key, local]) => [
    key,
    local + '@' + EMAIL_DOMAIN
  ])
);

export function defaultReportRecipient(env, business) {
  const key = reportGroupKey(business) || 'group';
  return (REPORT_RECIPIENT_LOCALS[key] || 'group') + '@' + emailDomain(env);
}

// Customer-facing path prefixes owned by each business (locale prefixes are
// stripped before matching). `group` is never filtered – it is the full report.
export const BUSINESS_PATH_PREFIXES = {
  travel: [
    '/',
    '/destinations',
    '/offers',
    '/hotels',
    '/places',
    '/blog',
    '/travel-guide',
    '/travel-info',
    '/booking-confirmed',
    '/booking-terms',
    '/search',
    '/customer-profile',
    '/restaurant'
  ],
  ecommerce: ['/ecommerce', '/products'],
  ventures: ['/ventures'],
  medical: ['/medical']
};

/** True when a request path belongs to the given business's section. */
export function pathForBusiness(pathname, business) {
  if (business === 'group') return true;
  let p = String(pathname || '/');
  // Locale prefixes (/en, /ms) are not part of the business section.
  p = p.replace(/^\/(en|ms)(?=\/|$)/, '') || '/';
  if (p.length > 1) p = p.replace(/\/+$/, '');
  const prefixes = BUSINESS_PATH_PREFIXES[business] || [];
  return prefixes.some((prefix) =>
    prefix === '/' ? p === '/' : p === prefix || p.startsWith(prefix + '/')
  );
}

/** From header for a daily analytics report – the group's own display name. */
export function reportSenderFor(env, business) {
  const key = reportGroupKey(business) || 'group';
  return REPORT_GROUPS[key].name + ' <' + businessEmailFor(env, key, 'info') + '>';
}

/** Recipient list for a daily report group (managed by super admins in D1). */
export async function reportRecipientsFor(env, business) {
  const key = reportGroupKey(business) || 'group';
  try {
    const res = await env.ADMIN_DB.prepare(
      'SELECT email FROM report_recipients WHERE business = ? ORDER BY id'
    )
      .bind(key)
      .all();
    const list = (res.results || [])
      .map((row) =>
        String(row.email || '')
          .trim()
          .toLowerCase()
      )
      .filter(Boolean);
    if (list.length) return list;
    // No rows: an intentionally emptied list stays empty once the seed ran.
    const seeded = await env.ADMIN_DB.prepare(
      "SELECT value FROM admin_kv WHERE key = 'migration:report_recipients_seeded'"
    ).first();
    if (seeded) return [];
  } catch {
    /* table not migrated yet – fall back to defaults */
  }
  // Legacy override: ANALYTICS_REPORT_EMAIL (comma separated) for the group report.
  if (key === 'group' && env.ANALYTICS_REPORT_EMAIL) {
    return String(env.ANALYTICS_REPORT_EMAIL)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  return [defaultReportRecipient(env, key)];
}

/**
 * KV list() returns at most 1000 keys per call – page through the cursor so
 * admin lists never silently truncate as data grows.
 */
export async function listAll(kv, prefix) {
  const keys = [];
  let cursor;
  for (;;) {
    const page = await kv.list(cursor ? { prefix, cursor } : { prefix });
    keys.push(...page.keys);
    if (page.list_complete || !page.cursor) break;
    cursor = page.cursor;
  }
  return { keys };
}
