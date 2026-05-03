import { randomUUID } from 'node:crypto';
import { db } from './db.js';
import { hashPassword } from './auth.js';

/**
 * En développement : crée un compte admin si aucun admin n’existe.
 * En production : définir BOOTSTRAP_ADMIN_EMAIL + BOOTSTRAP_ADMIN_PASSWORD pour créer le premier admin.
 */
export async function seedAdminIfNeeded() {
  const count = db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'admin'`).get() as { c: number };
  if (count.c > 0) return;

  const email =
    process.env.BOOTSTRAP_ADMIN_EMAIL ||
    (process.env.NODE_ENV === 'production' ? '' : 'admin@terangatrans.local');
  const password =
    process.env.BOOTSTRAP_ADMIN_PASSWORD ||
    (process.env.NODE_ENV === 'production' ? '' : 'AdminTeranga2026!');

  if (!email || !password) return;

  const exists = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email.toLowerCase());
  if (exists) return;

  const id = randomUUID();
  const password_hash = await hashPassword(password);
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, role, phone) VALUES (?, ?, ?, ?, 'admin', NULL)`
  ).run(id, email.toLowerCase(), password_hash, 'Administrateur');

  console.log(`[bootstrap] Compte admin créé : ${email}`);
}
