-- Alyafie Group Daily Report Recipients - v12
-- Email recipient lists for the per-business daily analytics reports.
-- Managed by super admins from the admin panel (add/remove addresses).
-- Seeded once with the default business inboxes by ensureSchema().

CREATE TABLE IF NOT EXISTS report_recipients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (business, email)
);

CREATE INDEX IF NOT EXISTS idx_report_recipients_business ON report_recipients (business);
