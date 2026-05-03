import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = process.env.SQLITE_PATH || path.join(dataDir, 'terangatrans.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('client','carrier','admin')),
      phone TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS carriers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      price_per_kg REAL NOT NULL,
      rating REAL NOT NULL DEFAULT 4.5,
      days_departure TEXT,
      tags TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      owner_user_id TEXT REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      carrier_id TEXT NOT NULL REFERENCES carriers(id),
      tracking_number TEXT NOT NULL UNIQUE,
      origin_city TEXT NOT NULL,
      destination_city TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      price_total REAL NOT NULL,
      package_type TEXT,
      description TEXT,
      recipient_name TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      recipient_address TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN ('pending','confirmed','in_transit','delivered','cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tracking_events (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      sort_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      location TEXT,
      occurred_at TEXT,
      done INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      carrier_id TEXT REFERENCES carriers(id),
      at_iso TEXT NOT NULL,
      slot_time TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('pickup','delivery')),
      status TEXT NOT NULL DEFAULT 'confirmed'
        CHECK(status IN ('pending','confirmed','cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_tracking ON orders(tracking_number);
    CREATE INDEX IF NOT EXISTS idx_carriers_dest ON carriers(destination);
    CREATE INDEX IF NOT EXISTS idx_carriers_owner ON carriers(owner_user_id);
    CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(user_id);
  `);
}
