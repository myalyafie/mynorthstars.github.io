import { fetchT } from './http.mjs';
import {
  REPORT_GROUPS,
  REPORT_GROUP_KEYS,
  reportGroupKey,
  pathForBusiness,
  listAll,
  reportRecipientsFor,
  reportSenderFor
} from './shared.mjs';

// Daily analytics email report (Cloudflare GraphQL Analytics -> insights -> email).
// Extracted from worker.mjs.

/* ---------- Daily analytics email report ---------- */

// Zone id is public (not a secret); it can be overridden with CF_ZONE_ID.
export const ANALYTICS_DEFAULT_ZONE = 'c590dec8a10975f4d9741dcd6fdedeb5';
export const ANALYTICS_DEFAULT_ACCOUNT = '8b68b0bca686504f41c713b6a7f5fed0';

export function escapeHtml(value) {
  return String(value == null ? '' : value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}

export function pctChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

/* ---------- First-party tracking (D1 analytics_events / analytics_sessions) ---------- */

const FUNNEL_STEPS = [
  'page_view',
  'view_item',
  'add_to_cart',
  'begin_checkout',
  'purchase',
  'generate_lead',
  'whatsapp_click',
  'phone_click'
];

export const EMPTY_TRACKING = {
  available: false,
  sessions: 0,
  users: 0,
  pageviews: 0,
  prevSessions: 0,
  prevUsers: 0,
  avgEngagementSec: 0,
  bounceRate: 0,
  conversions: 0,
  conversionRate: 0,
  revenue: 0,
  prevRevenue: 0,
  peakHour: null,
  topEvents: [],
  funnel: [],
  sources: [],
  devices: [],
  topProducts: [],
  topPages: []
};

/**
 * Collect extended on-site tracking for the last 24h (vs the prior 24h) from
 * the first-party D1 analytics tables. Every query is best-effort: a missing
 * table or mock DB must never break the daily report.
 */
export async function collectFirstPartyTracking(env) {
  if (!env || !env.ADMIN_DB || typeof env.ADMIN_DB.prepare !== 'function') {
    return EMPTY_TRACKING;
  }
  const db = env.ADMIN_DB;
  const first = async (sql) => {
    try {
      const r = await db.prepare(sql).first();
      return r || null;
    } catch {
      return null;
    }
  };
  const all = async (sql) => {
    try {
      const r = await db.prepare(sql).all();
      return (r && r.results) || [];
    } catch {
      return [];
    }
  };

  const last = await first(
    `SELECT COUNT(*) AS sessions, COUNT(DISTINCT vid) AS users,
            COALESCE(SUM(pageviews), 0) AS pageviews,
            COALESCE(SUM(engagement_ms), 0) AS engagement_ms,
            COALESCE(SUM(CASE WHEN converted = 1 THEN 1 ELSE 0 END), 0) AS conversions,
            COALESCE(SUM(revenue), 0) AS revenue,
            COALESCE(SUM(CASE WHEN pageviews <= 1 AND engagement_ms < 10000 THEN 1 ELSE 0 END), 0) AS bounces
     FROM analytics_sessions WHERE started_at >= datetime('now', '-1 day')`
  );
  if (!last) return EMPTY_TRACKING;

  const prev = await first(
    `SELECT COUNT(*) AS sessions, COUNT(DISTINCT vid) AS users,
            COALESCE(SUM(revenue), 0) AS revenue
     FROM analytics_sessions
     WHERE started_at >= datetime('now', '-2 days') AND started_at < datetime('now', '-1 day')`
  );

  const [topEvents, funnelRows, sources, devices, topProducts, topPages, peak] = await Promise.all([
    all(
      `SELECT event, COUNT(*) AS count FROM analytics_events
       WHERE created_at >= datetime('now', '-1 day') AND event <> 'session_meta'
       GROUP BY event ORDER BY count DESC LIMIT 12`
    ),
    all(
      `SELECT event, COUNT(DISTINCT sid) AS sessions FROM analytics_events
       WHERE created_at >= datetime('now', '-1 day')
         AND event IN ('page_view','view_item','add_to_cart','begin_checkout','purchase','generate_lead','whatsapp_click','phone_click')
       GROUP BY event`
    ),
    all(
      `SELECT COALESCE(NULLIF(source, ''), 'direct') AS source,
              COALESCE(NULLIF(medium, ''), 'none') AS medium,
              COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= datetime('now', '-1 day')
       GROUP BY 1, 2 ORDER BY sessions DESC LIMIT 6`
    ),
    all(
      `SELECT COALESCE(NULLIF(device, ''), 'unknown') AS device, COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= datetime('now', '-1 day')
       GROUP BY 1 ORDER BY sessions DESC`
    ),
    all(
      `SELECT item_id, COALESCE(MAX(item_name), '') AS item_name,
              COALESCE(SUM(CASE WHEN event = 'view_item' THEN 1 ELSE 0 END), 0) AS views,
              COALESCE(SUM(CASE WHEN event = 'add_to_cart' THEN 1 ELSE 0 END), 0) AS add_to_carts,
              COALESCE(SUM(CASE WHEN event = 'purchase' THEN 1 ELSE 0 END), 0) AS purchases,
              COALESCE(SUM(CASE WHEN event = 'purchase' THEN value ELSE 0 END), 0) AS revenue
       FROM analytics_events
       WHERE created_at >= datetime('now', '-1 day') AND item_id IS NOT NULL AND item_id <> ''
       GROUP BY item_id ORDER BY add_to_carts DESC, views DESC LIMIT 6`
    ),
    all(
      `SELECT COALESCE(NULLIF(path, ''), '/') AS path, COUNT(*) AS views,
              COUNT(DISTINCT sid) AS sessions
       FROM analytics_events
       WHERE event = 'page_view' AND created_at >= datetime('now', '-1 day') AND path <> ''
       GROUP BY path ORDER BY views DESC LIMIT 8`
    ),
    first(
      `SELECT CAST(strftime('%H', started_at, '+8 hours') AS INTEGER) AS hour,
              COUNT(*) AS sessions
       FROM analytics_sessions WHERE started_at >= datetime('now', '-1 day')
       GROUP BY 1 ORDER BY sessions DESC LIMIT 1`
    )
  ]);

  const sessions = Number(last.sessions || 0);
  const funnelMap = new Map(funnelRows.map((r) => [r.event, Number(r.sessions || 0)]));
  const funnel = FUNNEL_STEPS.map((step) => ({
    event: step,
    sessions: funnelMap.get(step) || 0
  })).filter((f) => f.sessions > 0);

  return {
    available: true,
    sessions,
    users: Number(last.users || 0),
    pageviews: Number(last.pageviews || 0),
    prevSessions: Number((prev && prev.sessions) || 0),
    prevUsers: Number((prev && prev.users) || 0),
    avgEngagementSec: sessions ? Math.round(Number(last.engagement_ms || 0) / sessions / 1000) : 0,
    bounceRate: sessions ? Math.round((Number(last.bounces || 0) / sessions) * 100) : 0,
    conversions: Number(last.conversions || 0),
    conversionRate: sessions
      ? Math.round((Number(last.conversions || 0) / sessions) * 1000) / 10
      : 0,
    revenue: Number(last.revenue || 0),
    prevRevenue: Number((prev && prev.revenue) || 0),
    peakHour: peak && peak.hour != null ? Number(peak.hour) : null,
    topEvents: topEvents.map((e) => ({ event: e.event, count: Number(e.count || 0) })),
    funnel,
    sources: sources.map((s) => ({
      label: s.source + (s.medium && s.medium !== 'none' ? ' / ' + s.medium : ''),
      sessions: Number(s.sessions || 0)
    })),
    devices: devices.map((d) => ({ label: d.device, sessions: Number(d.sessions || 0) })),
    topProducts: topProducts.map((p) => ({
      id: p.item_id,
      name: p.item_name || p.item_id,
      views: Number(p.views || 0),
      addToCarts: Number(p.add_to_carts || 0),
      purchases: Number(p.purchases || 0),
      revenue: Number(p.revenue || 0)
    })),
    topPages: topPages.map((p) => ({
      path: p.path,
      views: Number(p.views || 0),
      sessions: Number(p.sessions || 0)
    }))
  };
}

export async function analyticsGraphql(env, query, variables) {
  const token = env.CF_ANALYTICS_TOKEN;
  if (!token) throw new Error('analytics_not_configured');
  const res = await fetchT('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.errors && data.errors.length)) {
    throw new Error('graphql_error: ' + JSON.stringify(data.errors || []).slice(0, 200));
  }
  return data.data;
}

export function sumHttpGroups(groups) {
  let requests = 0;
  let pageViews = 0;
  for (const group of groups || []) {
    requests += (group.sum && group.sum.requests) || 0;
    pageViews += (group.sum && group.sum.pageViews) || 0;
  }
  return { requests, pageViews };
}

/**
 * Collect the raw numbers from the GraphQL Analytics API (3 small queries),
 * compute the insights, and render the email. Never sends by itself.
 */
export async function buildAnalyticsReport(env, business = 'group') {
  const groupKey = reportGroupKey(business) || 'group';
  const groupName = REPORT_GROUPS[groupKey].name;
  const zone = env.CF_ZONE_ID || ANALYTICS_DEFAULT_ZONE;
  const account = env.CF_ACCOUNT_ID || ANALYTICS_DEFAULT_ACCOUNT;
  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const lastFrom = iso(now - 24 * 3600e3);
  const lastTo = iso(now);
  const prevFrom = iso(now - 48 * 3600e3);
  const prevTo = iso(now - 24 * 3600e3);
  const weekFromDate = new Date(now - 7 * 86400e3).toISOString().slice(0, 10);
  const todayDate = new Date(now).toISOString().slice(0, 10);

  // 1) Traffic totals for last 24h, prior 24h and the 7-day baseline.
  //    The free plan caps 1hGroups at a 3-day range, so the baseline uses
  //    daily groups with date filters.
  const traffic = await analyticsGraphql(
    env,
    `query Traffic($zone: String!, $lastFrom: Time!, $lastTo: Time!, $prevFrom: Time!, $prevTo: Time!, $weekFromDate: Date!, $todayDate: Date!) {
      viewer { zones(filter: { zoneTag: $zone }) {
        last: httpRequests1hGroups(limit: 200, filter: { datetime_geq: $lastFrom, datetime_lt: $lastTo }) { sum { requests pageViews } }
        prev: httpRequests1hGroups(limit: 200, filter: { datetime_geq: $prevFrom, datetime_lt: $prevTo }) { sum { requests pageViews } }
        week: httpRequests1dGroups(limit: 10, filter: { date_geq: $weekFromDate, date_lt: $todayDate }) { sum { requests pageViews } }
      } }
    }`,
    { zone, lastFrom, lastTo, prevFrom, prevTo, weekFromDate, todayDate }
  );
  const zoneData = traffic.viewer.zones[0] || {};
  const last = sumHttpGroups(zoneData.last);
  const prev = sumHttpGroups(zoneData.prev);
  const week = sumHttpGroups(zoneData.week);
  const weekDailyAvg = Math.round(week.pageViews / 7);

  // 2) Breakdowns for the last 24h (top pages / countries). Referrers are
  //    plan-locked on the free plan, so they are queried separately and
  //    simply start working if the plan ever allows them.
  let allPages = [];
  let allPrevPages = [];
  let topReferrers = [];
  let topCountries = [];
  try {
    const breakdowns = await analyticsGraphql(
      env,
      `query Breakdowns($zone: String!, $from: Time!, $to: Time!, $prevFrom: Time!, $prevTo: Time!) {
        viewer { zones(filter: { zoneTag: $zone }) {
          topPages: httpRequestsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { clientRequestPath } }
          prevPages: httpRequestsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $prevFrom, datetime_lt: $prevTo }, orderBy: [count_DESC]) { count dimensions { clientRequestPath } }
      topCountries: httpRequestsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { clientCountryName } }
        } }
      }`,
      { zone, from: lastFrom, to: lastTo, prevFrom, prevTo }
    );
    const z = breakdowns.viewer.zones[0] || {};
    allPages = (z.topPages || [])
      .map((g) => ({
        label: g.dimensions.clientRequestPath || '/',
        count: g.count
      }))
      // Only customer-facing pages: hide RSC prefetch files, the rum beacon,
      // admin/api routes, static assets and crawler files.
      .filter((p) => {
        const label = p.label;
        if (
          label.startsWith('/__next') ||
          label.startsWith('/_next/') ||
          label.startsWith('/cdn-cgi/')
        ) {
          return false;
        }
        if (label.startsWith('/admin/') || label.startsWith('/api/')) return false;
        if (['/robots.txt', '/sitemap.xml', '/favicon.ico'].includes(label)) return false;
        return !/\.(js|css|png|jpe?g|gif|svg|ico|woff2?|ttf|map|txt|xml|json)$/i.test(label);
      });
    allPrevPages = (z.prevPages || []).map((g) => ({
      label: g.dimensions.clientRequestPath || '/',
      count: g.count
    }));
    topCountries = (z.topCountries || []).map((g) => ({
      label: g.dimensions.clientCountryName || '??',
      count: g.count
    }));
  } catch {
    /* breakdowns are optional – the email still goes out */
  }

  // Business scope: the group report covers the whole site; every business
  // report only keeps the pages that belong to that business's section.
  const scopedPages = (list) =>
    groupKey === 'group' ? list : list.filter((p) => pathForBusiness(p.label, groupKey));
  const scopedNow = scopedPages(allPages);
  const scopedPrev = scopedPages(allPrevPages);
  const topPages = scopedNow.slice(0, 10);
  const prevPages = scopedPrev;
  const bizRequests = scopedNow.reduce((sum, p) => sum + p.count, 0);
  const bizPrevRequests = scopedPrev.reduce((sum, p) => sum + p.count, 0);
  const bizPageCount = scopedNow.length;

  try {
    const referrers = await analyticsGraphql(
      env,
      `query Referrers($zone: String!, $from: Time!, $to: Time!) {
        viewer { zones(filter: { zoneTag: $zone }) {
          topReferrers: httpRequestsAdaptiveGroups(limit: 10, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { clientRefererHost } }
        } }
      }`,
      { zone, from: lastFrom, to: lastTo }
    );
    topReferrers = ((referrers.viewer.zones[0] || {}).topReferrers || [])
      .map((g) => ({ label: g.dimensions.clientRefererHost || '(direct)', count: g.count }))
      .filter((r) => r.label !== '(direct)' || r.count > 0);
  } catch {
    /* referrer data is not available on every plan */
  }

  // Business activity in the last 24h (D1 + KV) – ties traffic to outcomes.
  const activity = { messages: 0, calls: 0, leads: 0, orders: 0 };
  const businessLeads = {};
  try {
    const row = await env.ADMIN_DB.prepare(
      `SELECT
         (SELECT COUNT(*) FROM staff_messages WHERE created_at >= datetime('now', '-1 day')) AS messages,
         (SELECT COUNT(*) FROM staff_calls WHERE created_at >= datetime('now', '-1 day')) AS calls`
    ).first();
    if (row) {
      activity.messages = row.messages || 0;
      activity.calls = row.calls || 0;
    }
  } catch {
    /* D1 optional */
  }
  try {
    const cutoff = now - 24 * 3600e3;
    for (const [prefix, field] of [
      ['lead:', 'leads'],
      ['order:', 'orders']
    ]) {
      const entries = await listAll(env.ORDERS, prefix);
      for (const key of entries.keys) {
        const raw = await env.ORDERS.get(key.name);
        if (!raw) continue;
        try {
          const record = JSON.parse(raw);
          if (new Date(record.at || 0).getTime() >= cutoff) {
            activity[field] += 1;
            if (field === 'leads') {
              const leadBiz = reportGroupKey(record.business || 'travel');
              if (leadBiz) {
                businessLeads[leadBiz] = (businessLeads[leadBiz] || 0) + 1;
              }
            }
          }
        } catch {
          /* skip malformed record */
        }
      }
    }
  } catch {
    /* KV optional */
  }

  // 2b) Extended first-party tracking (group report only): unique visitors,
  // engagement, conversions, funnel, campaigns, devices, products, peak hour.
  const tracking = groupKey === 'group' ? await collectFirstPartyTracking(env) : EMPTY_TRACKING;

  // 3) Web Analytics RUM (account-scoped) – real browser sessions, not bots.
  const rum = {
    loads: 0,
    visits: 0,
    prevLoads: 0,
    countries: [],
    lcp: null,
    fcp: null,
    cls: null,
    ttfb: null,
    inp: null
  };
  try {
    const rumData = await analyticsGraphql(
      env,
      `query Rum($account: String!, $from: Time!, $to: Time!, $prevFrom: Time!, $prevTo: Time!) {
        viewer { accounts(filter: { accountTag: $account }) {
          last: rumPageloadEventsAdaptiveGroups(limit: 1, filter: { datetime_geq: $from, datetime_lt: $to }) { count sum { visits } }
          prev: rumPageloadEventsAdaptiveGroups(limit: 1, filter: { datetime_geq: $prevFrom, datetime_lt: $prevTo }) { count }
          byCountry: rumPageloadEventsAdaptiveGroups(limit: 10, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { countryName } }
        } }
      }`,
      { account, from: lastFrom, to: lastTo, prevFrom, prevTo }
    );
    const rumAccount = rumData.viewer.accounts[0] || {};
    rum.loads = (rumAccount.last && rumAccount.last[0] && rumAccount.last[0].count) || 0;
    rum.visits =
      (rumAccount.last &&
        rumAccount.last[0] &&
        rumAccount.last[0].sum &&
        rumAccount.last[0].sum.visits) ||
      0;
    rum.prevLoads = (rumAccount.prev && rumAccount.prev[0] && rumAccount.prev[0].count) || 0;
    rum.countries = (rumAccount.byCountry || []).map((g) => ({
      label: g.dimensions.countryName || '??',
      count: g.count
    }));

    // Best-effort Core Web Vitals – field names vary by API version.
    const cwv = await analyticsGraphql(
      env,
      `query Vitals($account: String!, $from: Time!, $to: Time!) {
        viewer { accounts(filter: { accountTag: $account }) {
          rumWebVitalsEventsAdaptiveGroups(limit: 1, filter: { datetime_geq: $from, datetime_lt: $to }) {
            count
            quantiles { lcpP50 fcpP50 clsP50 ttfbP50 inpP50 }
          }
        } }
      }`,
      { account, from: lastFrom, to: lastTo }
    ).catch(() => null);
    const vitalsRows = cwv
      ? (cwv.viewer.accounts[0] || {}).rumWebVitalsEventsAdaptiveGroups || []
      : [];
    const q = vitalsRows[0] && vitalsRows[0].quantiles;
    if (q) {
      rum.lcp = q.lcpP50;
      rum.fcp = q.fcpP50;
      rum.cls = q.clsP50;
      rum.ttfb = q.ttfbP50;
      rum.inp = q.inpP50;
    }
  } catch {
    /* RUM dataset unavailable – skip */
  }

  // ---- Insights ----
  const viewChange = pctChange(last.pageViews, prev.pageViews);
  const reqChange = pctChange(last.requests, prev.requests);
  const vsWeek = pctChange(last.pageViews, weekDailyAvg);
  const rumChange = pctChange(rum.loads, rum.prevLoads);
  const prevPageCounts = new Map(prevPages.map((p) => [p.label, p.count]));
  const topGrowing = topPages
    .map((p) => ({
      label: p.label,
      growth: p.count - (prevPageCounts.get(p.label) || 0),
      count: p.count
    }))
    .sort((a, b) => b.growth - a.growth)[0];
  const businessPages = topPages.filter((p) => /^\/(ecommerce|ventures|group)\//.test(p.label));
  const topPageTotal = topPages.reduce((sum, p) => sum + p.count, 0) || 1;
  const businessShare = businessPages.reduce((sum, p) => sum + p.count, 0) / topPageTotal;

  const callouts = [];
  if (rum.prevLoads) {
    if (rumChange <= -20) {
      callouts.push(
        '📉 Real browser loads down ' +
          Math.abs(rumChange) +
          '% (' +
          fmt(rum.loads) +
          ' vs ' +
          fmt(rum.prevLoads) +
          ').'
      );
    } else if (rumChange >= 20) {
      callouts.push(
        '📈 Real browser loads up ' +
          rumChange +
          '% (' +
          fmt(rum.loads) +
          ' vs ' +
          fmt(rum.prevLoads) +
          ').'
      );
    }
  }
  if (topGrowing && topGrowing.growth > 0) {
    callouts.push(
      '⭐ Fastest-growing page: ' +
        topGrowing.label +
        ' (+' +
        fmt(topGrowing.growth) +
        ' requests).'
    );
  }
  if (businessPages.length && businessShare >= 0.25) {
    const topBusiness = [...businessPages].sort((a, b) => b.count - a.count)[0];
    callouts.push(
      '🎯 Suggested focus: ' +
        topBusiness.label +
        ' drives ' +
        Math.round(businessShare * 100) +
        '% of top-page traffic – review its content and offers.'
    );
  }
  if (Math.abs(viewChange) >= 20) {
    callouts.push(
      (viewChange > 0 ? '📈 Edge traffic up ' : '📉 Edge traffic down ') +
        Math.abs(viewChange) +
        '% vs the previous 24h (bots/scanners included).'
    );
  }
  if (rum.lcp && rum.lcp > 2500) {
    callouts.push('🐢 Slow LCP: median ' + Math.round(rum.lcp) + 'ms (target < 2500ms).');
  }
  if (rum.ttfb && rum.ttfb > 800) {
    callouts.push('🐢 Slow TTFB: median ' + Math.round(rum.ttfb) + 'ms (target < 800ms).');
  }
  if (tracking.available) {
    if (tracking.prevSessions) {
      const sChange = pctChange(tracking.sessions, tracking.prevSessions);
      if (Math.abs(sChange) >= 20) {
        callouts.push(
          (sChange > 0 ? '📈 Tracked sessions up ' : '📉 Tracked sessions down ') +
            Math.abs(sChange) +
            '% (' +
            fmt(tracking.sessions) +
            ' vs ' +
            fmt(tracking.prevSessions) +
            ' previous 24h).'
        );
      }
    }
    if (tracking.conversionRate > 0) {
      callouts.push(
        '💎 Conversion rate ' +
          tracking.conversionRate +
          '% · ' +
          fmt(tracking.conversions) +
          ' converting sessions · ' +
          fmt(Math.round(tracking.revenue)) +
          ' MYR attributed revenue.'
      );
    }
    if (tracking.peakHour != null && tracking.sessions > 0) {
      callouts.push(
        '🕗 Peak visitor hour (MYT): ' + String(tracking.peakHour).padStart(2, '0') + ':00.'
      );
    }
  }
  if (!callouts.length) {
    callouts.push('✅ No major changes – performance is in the normal range.');
  }

  const vitalsBits = [];
  if (rum.lcp) vitalsBits.push('LCP ' + Math.round(rum.lcp) + 'ms');
  if (rum.ttfb) vitalsBits.push('TTFB ' + Math.round(rum.ttfb) + 'ms');
  if (rum.cls != null) vitalsBits.push('CLS ' + rum.cls);
  const vitalsLabel = vitalsBits.length ? vitalsBits.join(' · ') : 'not available';
  const countryList = rum.countries.length
    ? { label: 'Top countries (RUM visitors)', items: rum.countries }
    : { label: 'Top countries (Edge requests)', items: topCountries };

  const NL = String.fromCharCode(10);
  const leadsByBiz = Object.entries(businessLeads)
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => k + ': ' + fmt(n))
    .join(' · ');
  const joinLabelCount = (items, labelKey, countKey) =>
    items.length
      ? items.map((i) => i[labelKey] + ': ' + fmt(i[countKey])).join(' · ')
      : 'not available';
  const trackingLines = tracking.available
    ? [
        '',
        'EXTENDED TRACKING (first-party, last 24h)',
        'Unique visitors: ' +
          fmt(tracking.users) +
          (tracking.prevUsers ? ' (prior 24h: ' + fmt(tracking.prevUsers) + ')' : ''),
        'Sessions: ' +
          fmt(tracking.sessions) +
          ' · Page views: ' +
          fmt(tracking.pageviews) +
          ' · Avg engagement: ' +
          tracking.avgEngagementSec +
          's · Bounce rate: ' +
          tracking.bounceRate +
          '%',
        'Conversions: ' +
          fmt(tracking.conversions) +
          ' (' +
          tracking.conversionRate +
          '%) · Attributed revenue: ' +
          fmt(Math.round(tracking.revenue)) +
          ' MYR',
        'Peak hour (MYT): ' +
          (tracking.peakHour == null
            ? 'n/a'
            : String(tracking.peakHour).padStart(2, '0') + ':00'),
        'Funnel (sessions): ' +
          (tracking.funnel.length
            ? tracking.funnel.map((f) => f.event + ' ' + fmt(f.sessions)).join(' → ')
            : 'not available'),
        'Top events: ' + joinLabelCount(tracking.topEvents, 'event', 'count'),
        'Traffic sources: ' + joinLabelCount(tracking.sources, 'label', 'sessions'),
        'Devices: ' + joinLabelCount(tracking.devices, 'label', 'sessions'),
        'Top products: ' +
          (tracking.topProducts.length
            ? tracking.topProducts
                .map(
                  (p) =>
                    p.name +
                    ': ' +
                    fmt(p.views) +
                    ' views · ' +
                    fmt(p.addToCarts) +
                    ' carts · ' +
                    fmt(p.purchases) +
                    ' purchases'
                )
                .join(' | ')
            : 'not available'),
        'Top tracked pages: ' + joinLabelCount(tracking.topPages, 'path', 'views'),
        'Inquiries by business: ' + (leadsByBiz || 'none')
      ]
    : ['', 'EXTENDED TRACKING (first-party, last 24h): not available'];
  const subject = groupName + ' analytics report – ' + new Date(now).toISOString().slice(0, 10);
  const text = [
    subject,
    'REAL VISITORS (RUM) – last 24h',
    'Page loads: ' +
      fmt(rum.loads) +
      (rum.prevLoads ? ' (' + (rumChange > 0 ? '+' : '') + rumChange + '% vs previous 24h)' : ''),
    'Visits: ' + fmt(rum.visits),
    '',
    'EDGE / BOT TRAFFIC (secondary)',
    'Page views: ' +
      fmt(last.pageViews) +
      ' (' +
      (viewChange > 0 ? '+' : '') +
      viewChange +
      '%) · 7-day daily avg: ' +
      fmt(weekDailyAvg) +
      ' (' +
      (vsWeek > 0 ? '+' : '') +
      vsWeek +
      '%)',
    'Requests: ' + fmt(last.requests) + ' (' + (reqChange > 0 ? '+' : '') + reqChange + '%)',
    '',
    'Callouts:',
    ...callouts.map((c) => '- ' + c),
    '',
    'Top pages (customer-facing):',
    ...(topPages.length
      ? topPages.map((p) => '- ' + p.label + ': ' + fmt(p.count))
      : ['- not available']),
    countryList.label + ':',
    ...(countryList.items.length
      ? countryList.items.map((c) => '- ' + c.label + ': ' + fmt(c.count))
      : ['- not available']),
    'Top referrers:',
    ...(topReferrers.length
      ? topReferrers.slice(0, 5).map((r) => '- ' + r.label + ': ' + fmt(r.count))
      : ['- not available']),
    'Web vitals: ' + vitalsLabel,
    '',
    'Business activity (24h): ' +
      activity.messages +
      ' staff messages · ' +
      activity.calls +
      ' calls · ' +
      activity.leads +
      ' new inquiries · ' +
      activity.orders +
      ' paid orders',
    ...trackingLines,
    '',
    'Admin panel: https://alyafie.my/admin/'
  ].join(NL);

  // ---- Email building blocks (tables + inline styles for email clients) ----
  const sectionTitle = (titleText) =>
    '<h3 style="margin:24px 0 10px;font-size:14px;font-weight:800;color:#232f78;border-bottom:2px solid #f3ecd9;padding-bottom:5px;">' +
    escapeHtml(titleText) +
    '</h3>';

  const kpiCard = (label, value, deltaText) => {
    const text = String(deltaText == null ? '' : deltaText);
    const positive = text.startsWith('+');
    const negative = text.startsWith('-');
    const dColor = positive ? '#12805c' : negative ? '#c0392b' : '#54646e';
    const arrow = positive ? '▲' : negative ? '▼' : '';
    return (
      '<td style="padding:0 6px;vertical-align:top;" width="25%">' +
      '<div style="background:#fff;border:1px solid #e2e8f2;border-radius:14px;padding:14px 16px;">' +
      '<div style="font-size:11px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#64748b;">' +
      escapeHtml(label) +
      '</div>' +
      '<div style="margin-top:8px;font-size:22px;font-weight:800;color:#132420;line-height:1;" dir="ltr">' +
      escapeHtml(value) +
      '</div>' +
      '<div style="margin-top:7px;font-size:10.5px;font-weight:700;color:' +
      dColor +
      ';">' +
      (arrow ? arrow + ' ' : '') +
      escapeHtml(text.replace(/^[+-]/, '')) +
      '</div>' +
      '</div></td>'
    );
  };

  const calloutBox = (calloutText) => {
    return (
      '<div style="margin:10px 0;padding:10px 16px;border-left:4px solid #2b3990;background:#eef6ff;border-radius:8px;color:#1b2560;font-size:13px;line-height:1.7;">' +
      escapeHtml(calloutText) +
      '</div>'
    );
  };

  const flagEmoji = (code) =>
    /^[A-Z]{2}$/.test(code)
      ? String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)))
      : '🌍';

  // ---- Per-business report (Alyafie Travel, eCommerce, Ventures, Medical) ----
  // Only that business's pages and activity are shared – no group-wide
  // traffic, staff activity, countries, referrers or RUM numbers.
  if (groupKey !== 'group') {
    const dateLabel = new Date(now).toISOString().slice(0, 10);
    const bizSubject = groupName + ' analytics report – ' + dateLabel;
    const bizChange = pctChange(bizRequests, bizPrevRequests);
    const bizPrevCounts = new Map(prevPages.map((p) => [p.label, p.count]));
    const bizTopGrowing = topPages
      .map((p) => ({
        label: p.label,
        growth: p.count - (bizPrevCounts.get(p.label) || 0),
        count: p.count
      }))
      .sort((a, b) => b.growth - a.growth)[0];
    let bizOrders = 0;
    try {
      const row = await env.ADMIN_DB.prepare(
        "SELECT COUNT(*) AS c FROM orders WHERE business = ? AND payment_status = 'paid' AND created_at >= datetime('now', '-1 day')"
      )
        .bind(groupKey)
        .first();
      bizOrders = Number((row && row.c) || 0);
    } catch {
      /* orders optional */
    }
    const bizLeads = businessLeads[groupKey] || 0;
    const siteRequests = allPages.reduce((sum, p) => sum + p.count, 0);

    const bizCallouts = [];
    if (bizPrevRequests > 0 && Math.abs(bizChange) >= 20) {
      bizCallouts.push(
        (bizChange > 0 ? '📈 Page traffic up ' : '📉 Page traffic down ') +
          Math.abs(bizChange) +
          '% vs the previous 24h.'
      );
    }
    if (bizTopGrowing && bizTopGrowing.growth > 0) {
      bizCallouts.push(
        '⭐ Fastest-growing page: ' +
          bizTopGrowing.label +
          ' (+' +
          fmt(bizTopGrowing.growth) +
          ' requests).'
      );
    }
    if (siteRequests > 0) {
      bizCallouts.push(
        '🎯 ' +
          groupName +
          ' pages get ' +
          Math.round((bizRequests / siteRequests) * 100) +
          '% of site page requests.'
      );
    }
    if (!bizCallouts.length) {
      bizCallouts.push('✅ No major changes – performance is in the normal range.');
    }

    const bizText = [
      bizSubject,
      groupName + ' – website activity for the last 24 hours',
      '',
      'Page requests (24h): ' +
        fmt(bizRequests) +
        ' (' +
        (bizChange > 0 ? '+' : '') +
        bizChange +
        '% vs previous 24h)',
      'Pages with traffic: ' + fmt(bizPageCount),
      'New inquiries: ' + fmt(bizLeads),
      'Paid orders: ' + fmt(bizOrders),
      '',
      'Highlights:',
      ...bizCallouts.map((c) => '- ' + c),
      '',
      'Top pages:',
      ...(topPages.length
        ? topPages.map((p) => '- ' + p.label + ': ' + fmt(p.count))
        : ['- not available']),
      '',
      'Admin panel: https://alyafie.my/admin/'
    ].join(NL);

    const bizMaxPage = Math.max(...topPages.map((p) => p.count), 1);
    const bizPageRows = topPages.length
      ? topPages
          .map(
            (p) =>
              '<tr style="height:16px;">' +
              '<td style="padding:3px 0;font-size:12px;color:#334155;" dir="ltr" width="55%">' +
              escapeHtml(p.label) +
              '</td>' +
              '<td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;" dir="ltr">' +
              fmt(p.count) +
              '</td>' +
              '<td style="padding:3px 0;">' +
              '<div style="height:7px;border-radius:4px;background:#e2e8f0;">' +
              '<div style="height:7px;border-radius:4px;background:#2b3990;width:' +
              Math.max(4, Math.round((p.count / bizMaxPage) * 100)) +
              '%;"></div></div></td>' +
              '</tr>'
          )
          .join('')
      : '<tr><td style="font-size:13px;color:#54646e;">not available</td></tr>';

    const bizHtml =
      '<div dir="ltr" style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:640px;margin:0 auto;background:#f3f4f8;">' +
      '<div style="max-width:640px;margin:0 auto;border-radius:16px;border:1px solid #e2e8f2;overflow:hidden;background:#ffffff;">' +
      '<div style="background:#0f172a;padding:24px 28px;color:#ffffff;">' +
      '<div style="font-size:20px;font-weight:800;letter-spacing:.3px;color:#ffffff;">' +
      escapeHtml(groupName) +
      '</div>' +
      '<div style="margin-top:4px;font-size:12px;font-weight:700;color:#f2c14e;">' +
      escapeHtml(bizSubject) +
      '</div>' +
      '<div style="margin-top:6px;font-size:11px;color:#94a3b8;">' +
      new Date(now).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      }) +
      '</div></div>' +
      '<div style="padding:24px 28px;">' +
      '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
      kpiCard(
        'Page requests (24h)',
        fmt(bizRequests),
        (bizChange > 0 ? '+' : '') + bizChange + '% vs prior 24h'
      ) +
      kpiCard('Pages with traffic', fmt(bizPageCount), '') +
      kpiCard('New inquiries', fmt(bizLeads), '') +
      kpiCard('Paid orders', fmt(bizOrders), '') +
      '</tr></table>' +
      sectionTitle('Highlights') +
      bizCallouts.map(calloutBox).join('') +
      sectionTitle('Top pages') +
      '<table role="presentation" width="100%" style="border-collapse:collapse;">' +
      bizPageRows +
      '</table>' +
      '<p style="margin-top:20px;font-size:12px;color:#64748b;text-align:center;">' +
      '<a href="https://alyafie.my/admin/" style="color:#146a8e;font-weight:700;">Admin panel</a>' +
      '</p>' +
      '</div></div>';

    return {
      subject: bizSubject,
      text: bizText,
      html: bizHtml,
      insights: {
        business: groupKey,
        requests: bizRequests,
        change: bizChange,
        topPages,
        inquiries: bizLeads,
        orders: bizOrders,
        callouts: bizCallouts
      }
    };
  }

  const maxPage = Math.max(...topPages.map((p) => p.count), 1);
  const pageRows = topPages.length
    ? topPages
        .map(
          (p) =>
            '<tr style="height:16px;">' +
            '<td style="padding:3px 0;font-size:12px;color:#334155;" dir="ltr" width="55%">' +
            escapeHtml(p.label) +
            '</td>' +
            '<td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;" dir="ltr">' +
            fmt(p.count) +
            '</td>' +
            '<td style="padding:3px 0;">' +
            '<div style="height:7px;border-radius:4px;background:#e2e8f0;">' +
            '<div style="height:7px;border-radius:4px;background:#2b3990;width:' +
            Math.max(4, Math.round((p.count / maxPage) * 100)) +
            '%;"></div></div></td>' +
            '</tr>'
        )
        .join('')
    : '<tr><td style="font-size:13px;color:#54646e;">not available</td></tr>';

  // Countries: flag emoji (where supported) + code chip + bar, so the ranking
  // is readable even on clients that don't render flag emoji (e.g. Windows).
  const maxCountry = Math.max(...countryList.items.map((c) => c.count), 1);
  const countryRows = countryList.items.length
    ? countryList.items
        .slice(0, 5)
        .map(
          (c) =>
            '<tr style="height:15px;">' +
            '<td style="padding:3px 0;font-size:12px;color:#232f78;" dir="ltr" width="55%">' +
            flagEmoji(c.label) +
            ' <strong style="margin-right:4px;">' +
            escapeHtml(c.label) +
            '</strong></td>' +
            '<td style="width:100%;padding:3px 8px;">' +
            '<div style="height:10px;border-radius:999px;background:#e2e8f0;">' +
            '<div style="height:10px;border-radius:999px;background:#2b3990;width:' +
            Math.max(4, Math.round((c.count / maxCountry) * 100)) +
            '%;"></div></div></td>' +
            '<td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;" dir="ltr">' +
            fmt(c.count) +
            '</td></tr>'
        )
        .join('')
    : '<tr><td style="font-size:13px;color:#54646e;">not available</td></tr>';

  const activityCard = (label, value, accent) =>
    '<td style="padding:0 6px;vertical-align:top;" width="25%">' +
    '<div style="background:' +
    accent.bg +
    ';border:1px solid ' +
    accent.border +
    ';border-radius:12px;padding:12px 16px;text-align:center;">' +
    '<div style="font-size:11px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:' +
    accent.text +
    ';">' +
    escapeHtml(label) +
    '</div>' +
    '<div style="margin-top:8px;font-size:22px;font-weight:800;color:#132420;line-height:1;" dir="ltr">' +
    escapeHtml(value) +
    '</div>' +
    '</div></td>';

  const emeraldAccent = { bg: '#eaf7fd', border: '#99dff5', text: '#105a78' };
  const goldAccent = { bg: '#fff7ea', border: '#ffbf66', text: '#a85a07' };
  const oceanAccent = { bg: '#eceefa', border: '#ccd0f0', text: '#232f78' };
  const greenAccent = { bg: '#e9f9f1', border: '#9fe0c6', text: '#0c4d38' };

  // Extended first-party tracking section (funnel, events, sources, products).
  const trackingPairTable = (titleText, items, cellA, cellB) =>
    sectionTitle(titleText) +
    '<table role="presentation" width="100%" style="border-collapse:collapse;">' +
    (items.length
      ? items
          .map(
            (item) =>
              '<tr>' +
              '<td style="padding:3px 0;font-size:12px;color:#475569;" dir="ltr">' +
              escapeHtml(cellA(item)) +
              '</td>' +
              '<td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;text-align:right;" dir="ltr">' +
              escapeHtml(cellB(item)) +
              '</td></tr>'
          )
          .join('')
      : '<tr><td style="font-size:12px;color:#54646e;">not available</td></tr>') +
    '</table>';

  const trackingHtml = tracking.available
    ? sectionTitle('Extended tracking (first-party, last 24h)') +
      '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
      kpiCard('Unique visitors', fmt(tracking.users), tracking.prevUsers ? 'prev 24h ' + fmt(tracking.prevUsers) : '') +
      kpiCard('Sessions', fmt(tracking.sessions), tracking.prevSessions ? 'prev 24h ' + fmt(tracking.prevSessions) : '') +
      kpiCard('Avg engagement', tracking.avgEngagementSec + 's', 'bounce ' + tracking.bounceRate + '%') +
      kpiCard('Conversion rate', tracking.conversionRate + '%', fmt(Math.round(tracking.revenue)) + ' MYR') +
      '</tr></table>' +
      '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
      '<td style="padding-right:12px;width:50%;vertical-align:top;">' +
      trackingPairTable('Conversion funnel (sessions)', tracking.funnel, (f) => f.event, (f) => fmt(f.sessions)) +
      trackingPairTable('Top events', tracking.topEvents, (e) => e.event, (e) => fmt(e.count)) +
      trackingPairTable('Traffic sources', tracking.sources, (s) => s.label, (s) => fmt(s.sessions)) +
      trackingPairTable('Devices', tracking.devices, (d) => d.label, (d) => fmt(d.sessions)) +
      '</td>' +
      '<td style="padding-left:12px;width:50%;vertical-align:top;">' +
      trackingPairTable('Top tracked pages', tracking.topPages, (p) => p.path, (p) => fmt(p.views)) +
      trackingPairTable('Top products', tracking.topProducts, (p) => p.name, (p) => fmt(p.views) + ' views · ' + fmt(p.purchases) + ' sold') +
      (tracking.peakHour == null
        ? ''
        : '<p style="margin:8px 0 0;font-size:12px;color:#475569;">Peak hour (MYT): <strong>' +
          String(tracking.peakHour).padStart(2, '0') +
          ':00</strong></p>') +
      (leadsByBiz
        ? '<p style="margin:8px 0 0;font-size:12px;color:#475569;">Inquiries by business: <strong>' +
          escapeHtml(leadsByBiz) +
          '</strong></p>'
        : '') +
      '</td></tr></table>'
    : sectionTitle('Extended tracking (first-party)') +
      '<p style="font-size:13px;color:#54646e;">Not available (no first-party tracking rows in the last 24h).</p>';

  const html =
    '<div dir="ltr" style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:640px;margin:0 auto;background:#f3f4f8;">' +
    '<div style="max-width:640px;margin:0 auto;border-radius:16px;border:1px solid #e2e8f2;overflow:hidden;background:#ffffff;">' +
    // Header
    '<div style="background:#0f172a;padding:24px 28px;color:#ffffff;">' +
    '<div style="font-size:20px;font-weight:800;letter-spacing:.3px;color:#ffffff;">' +
    escapeHtml(groupName) +
    '</div>' +
    '<div style="margin-top:4px;font-size:12px;font-weight:700;color:#f2c14e;">' +
    escapeHtml(subject) +
    '</div>' +
    '<div style="margin-top:6px;font-size:11px;color:#94a3b8;">' +
    new Date(now).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    }) +
    '</div></div>' +
    // Content
    '<div style="padding:24px 28px;">' +
    // KPI cards
    '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
    kpiCard(
      'Real visitors',
      fmt(rum.loads),
      rum.prevLoads ? (rumChange > 0 ? '+' : '') + rumChange + '% vs prior 24h' : 'last 24h',
      oceanAccent
    ) +
    kpiCard('Real visits', fmt(rum.visits), '') +
    kpiCard(
      'Edge requests (24h)',
      fmt(last.requests),
      (reqChange > 0 ? '+' : '') + reqChange + '%'
    ) +
    kpiCard(
      'Edge page views (24h)',
      fmt(last.pageViews),
      (viewChange > 0 ? '+' : '') + viewChange + '%'
    ) +
    '</tr></table>' +
    // Callouts
    sectionTitle('Highlights') +
    callouts.map(calloutBox).join('') +
    // Top pages
    sectionTitle('Top pages (customer-facing)') +
    '<table role="presentation" width="100%" style="border-collapse:collapse;">' +
    pageRows +
    '</table>' +
    // Countries + referrers
    '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
    '<td style="padding-right:12px;width:50%;vertical-align:top;">' +
    sectionTitle(countryList.label) +
    countryRows +
    '</td>' +
    '<td style="padding-left:12px;width:50%;vertical-align:top;">' +
    sectionTitle('Top referrers') +
    '<table role="presentation" width="100%" style="border-collapse:collapse;">' +
    topReferrers
      .slice(0, 5)
      .map(
        (r) =>
          '<tr><td style="padding:3px 0;font-size:12px;color:#475569;" dir="ltr">' +
          escapeHtml(r.label) +
          '</td><td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;" dir="ltr">' +
          fmt(r.count) +
          '</td></tr>'
      )
      .join('') +
    '</table>' +
    '</td>' +
    '</tr></table>' +
    // Business activity strip
    '<div style="margin-top:24px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;">' +
    '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
    activityCard('Staff messages', activity.messages, oceanAccent) +
    activityCard('Calls', activity.calls, goldAccent) +
    activityCard('New inquiries', activity.leads, emeraldAccent) +
    activityCard('Paid orders', activity.orders, greenAccent) +
    '</tr></table>' +
    '</div>' +
    trackingHtml +
    '<p style="margin-top:20px;font-size:12px;color:#64748b;text-align:center;">' +
    '<a href="https://alyafie.my/admin/" style="color:#146a8e;font-weight:700;">Admin panel</a>' +
    '</p>' +
    '</div></div>';

  return {
    subject,
    text,
    html,
    insights: {
      business: groupKey,
      rum,
      rumChange,
      viewChange,
      reqChange,
      vsWeek,
      callouts,
      topPages,
      topReferrers,
      topCountries,
      activity,
      tracking
    }
  };
}

/**
 * Send one group's analytics report (used by the cron and the manual endpoint).
 * The sender display name is always the group's own brand (e.g. "Alyafie Group"
 * or "Alyafie Travel") and recipients come from the super-admin managed
 * report_recipients table (legacy ANALYTICS_REPORT_EMAIL fallback for group).
 */
export async function sendAnalyticsReportEmail(env, business = 'group') {
  if (!env.CF_ANALYTICS_TOKEN) return { sent: false, reason: 'analytics_not_configured' };
  const key = reportGroupKey(business) || 'group';
  const report = await buildAnalyticsReport(env, key);
  const to = await reportRecipientsFor(env, key);
  const from = reportSenderFor(env, key);
  if (!to.length) {
    return {
      sent: false,
      reason: 'no_recipients',
      business: key,
      subject: report.subject,
      recipients: []
    };
  }
  let result = { sent: false, reason: 'email_not_configured' };
  if (env.EMAIL && typeof env.EMAIL.send === 'function') {
    try {
      await env.EMAIL.send({
        to,
        from,
        subject: report.subject,
        text: report.text,
        html: report.html
      });
      result = { sent: true, reason: '' };
    } catch {
      /* fall back to Resend below */
    }
  }
  if (!result.sent && env.RESEND_KEY) {
    try {
      const res = await fetchT('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + env.RESEND_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from,
          to,
          subject: report.subject,
          text: report.text,
          html: report.html
        })
      });
      result = { sent: res.ok, reason: res.ok ? '' : 'resend_failed' };
    } catch (err) {
      result = { sent: false, reason: String(err).slice(0, 200) };
    }
  }
  return {
    sent: result.sent,
    reason: result.reason,
    business: key,
    subject: report.subject,
    recipients: to
  };
}

/** Send the daily report to every group (Alyafie Group + four businesses). */
export async function sendAnalyticsReports(env) {
  const results = [];
  for (const business of REPORT_GROUP_KEYS) {
    try {
      results.push(await sendAnalyticsReportEmail(env, business));
    } catch (err) {
      results.push({ sent: false, business, reason: String(err).slice(0, 200) });
    }
  }
  return results;
}

// ---------- Main request handler ----------
