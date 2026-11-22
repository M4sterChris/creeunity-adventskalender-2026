-- A shared daily account budget. No puzzle solutions or participant seed data.
CREATE TABLE IF NOT EXISTS daily_attempts (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  failed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, date_key)
);
CREATE INDEX IF NOT EXISTS daily_attempts_date ON daily_attempts(date_key);
