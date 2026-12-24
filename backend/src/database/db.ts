
import Database from "better-sqlite3";

const db = new Database("authlab.db");

db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");

// Users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT,
    role TEXT NOT NULL DEFAULT 'USER'
      CHECK (role IN ('USER', 'ADMIN')),
    google_id TEXT UNIQUE,
    created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
  );
`);

// Refresh tokens table
db.exec(`
  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    family_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    revoked_at INTEGER,
    replaced_by_id INTEGER,
    created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE CASCADE,

    FOREIGN KEY (replaced_by_id)
      REFERENCES refresh_tokens(id)
  );
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_refresh_token_family
  ON refresh_tokens(family_id);

  CREATE INDEX IF NOT EXISTS idx_refresh_token_user
  ON refresh_tokens(user_id);
`);

export default db;
