-- Verified personal recovery email for admin login OTP fallback.
ALTER TABLE admin_users ADD COLUMN alias_verified_at TEXT;

CREATE TABLE IF NOT EXISTS admin_recovery_codes (
  user_id TEXT PRIMARY KEY REFERENCES admin_users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
