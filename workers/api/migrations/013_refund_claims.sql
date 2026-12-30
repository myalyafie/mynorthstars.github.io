-- Atomic refund claim table: prevents two concurrent refund calls for the same order.
CREATE TABLE IF NOT EXISTS refund_claims (
  ref TEXT PRIMARY KEY,
  claim_id TEXT NOT NULL,
  claimed_at TEXT NOT NULL DEFAULT (datetime('now')),
  claimed_by TEXT
);
