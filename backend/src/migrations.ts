import { db } from './db.js';

/** Mises à jour incrémentales pour bases SQLite déjà créées */
export function runMigrations() {
  const cols = db.prepare(`PRAGMA table_info(carriers)`).all() as { name: string }[];
  if (!cols.some((c) => c.name === 'owner_user_id')) {
    db.exec(`ALTER TABLE carriers ADD COLUMN owner_user_id TEXT REFERENCES users(id)`);
  }

  const userRow = db.prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name='users'`).get() as
    | { sql: string }
    | undefined;
  if (userRow?.sql && !userRow.sql.includes("'admin'")) {
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN');
    db.exec(`
      CREATE TABLE users_new (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('client','carrier','admin')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
    db.exec(`INSERT INTO users_new SELECT * FROM users;`);
    db.exec(`DROP TABLE users;`);
    db.exec(`ALTER TABLE users_new RENAME TO users;`);
    db.exec('COMMIT');
    db.exec('PRAGMA foreign_keys = ON');
  }

  const userCols = db.prepare(`PRAGMA table_info(users)`).all() as { name: string }[];
  if (!userCols.some((c) => c.name === 'phone')) {
    db.exec(`ALTER TABLE users ADD COLUMN phone TEXT`);
  }
}
