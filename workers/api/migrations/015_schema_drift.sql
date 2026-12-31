-- Schema drift repair: these objects were created only by the runtime
-- ensureSchema() (workers/api/src/schema.mjs) and had no numbered migration,
-- so a fresh D1 provisioned from the migrations alone was missing them.
-- (Existing databases already have them via ensureSchema — do not re-run this
-- on a database that already has the columns.)
CREATE TABLE IF NOT EXISTS error_log (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  message TEXT NOT NULL,
  path TEXT,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_error_log_created ON error_log(created_at);

ALTER TABLE product_images ADD COLUMN storage_key TEXT;
ALTER TABLE products ADD COLUMN storefront TEXT NOT NULL DEFAULT 'northstar';
ALTER TABLE products ADD COLUMN sample INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN origin_country TEXT;
