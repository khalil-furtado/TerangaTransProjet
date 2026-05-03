import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import { hashPassword, verifyPassword, signToken } from '../auth.js';
import { zodErrorMessage } from '../zodMessages.js';
import type { AuthedRequest } from '../middleware/requireAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

const patchMeSchema = z.object({
  email: z.string().email(),
  currentPassword: z.string().min(1, { message: 'Mot de passe actuel requis.' }),
  newPassword: z.string().min(8).optional(),
});

const registerSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(2),
    role: z.enum(['client', 'carrier']),
    /** Obligatoire si rôle transporteur — jamais renvoyé dans les réponses /auth (réserve admin). */
    phone: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'carrier') {
      const p = data.phone?.trim() ?? '';
      if (p.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Indiquez un numéro de téléphone joignable (min. 8 caractères, indicatif inclus).',
          path: ['phone'],
        });
      }
      if (p.length > 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Numéro de téléphone trop long.',
          path: ['phone'],
        });
      }
    }
  });

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const { email, password, name, role, phone } = parsed.data;
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) {
    res.status(409).json({ message: 'Cet email est déjà utilisé' });
    return;
  }
  const id = randomUUID();
  const password_hash = await hashPassword(password);
  const emailLc = email.toLowerCase();
  const phoneStored = role === 'carrier' ? (phone ?? '').trim() : null;

  const tx = db.transaction(() => {
    db.prepare('INSERT INTO users (id, email, password_hash, name, role, phone) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      emailLc,
      password_hash,
      name,
      role,
      phoneStored
    );
    if (role === 'carrier') {
      const carrierId = randomUUID();
      db.prepare(
        `INSERT INTO carriers (id, name, origin, destination, price_per_kg, rating, days_departure, tags, active, owner_user_id)
         VALUES (?, ?, 'Dakar', 'Paris', 3000, 4.5, 'Sur demande', 'GP', 1, ?)`
      ).run(carrierId, `${name} — GP`, id);
    }
  });
  tx();

  const token = signToken({ sub: id, email: emailLc, role });
  res.status(201).json({
    token,
    user: { id, email: emailLc, name, role },
  });
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const { email, password } = parsed.data;
  const row = db
    .prepare('SELECT id, email, password_hash, name, role FROM users WHERE email = ?')
    .get(email.toLowerCase()) as
    | { id: string; email: string; password_hash: string; name: string; role: string }
    | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    return;
  }
  const token = signToken({ sub: row.id, email: row.email, role: row.role });
  res.json({
    token,
    user: { id: row.id, email: row.email, name: row.name, role: row.role },
  });
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  const row = db
    .prepare('SELECT id, email, name, role FROM users WHERE id = ?')
    .get(req.user!.sub) as { id: string; email: string; name: string; role: string } | undefined;
  if (!row) {
    res.status(404).json({ message: 'Utilisateur introuvable' });
    return;
  }
  res.json({ id: row.id, email: row.email, name: row.name, role: row.role });
});

/** Mise à jour email / mot de passe — exposé en PATCH, PUT et POST pour compatibilité (certains hébergeurs bloquent PATCH). */
const updateMeHandler: RequestHandler = async (req, res) => {
  const authed = req as AuthedRequest;
  const parsed = patchMeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const id = authed.user!.sub;
  const row = db
    .prepare('SELECT id, email, password_hash, name, role FROM users WHERE id = ?')
    .get(id) as
    | { id: string; email: string; password_hash: string; name: string; role: string }
    | undefined;
  if (!row) {
    res.status(404).json({ message: 'Utilisateur introuvable' });
    return;
  }
  if (!verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    res.status(401).json({ message: 'Mot de passe actuel incorrect.' });
    return;
  }
  const emailLc = parsed.data.email.toLowerCase().trim();
  const emailChanged = emailLc !== row.email;
  const pwChange = Boolean(parsed.data.newPassword && parsed.data.newPassword.length >= 8);
  if (!emailChanged && !pwChange) {
    res.status(400).json({
      message: 'Aucune modification : le nouvel email est identique et aucun nouveau mot de passe n’a été fourni.',
    });
    return;
  }
  if (emailChanged) {
    const taken = db.prepare('SELECT id FROM users WHERE lower(email) = ? AND id != ?').get(emailLc, id);
    if (taken) {
      res.status(409).json({ message: 'Cet email est déjà utilisé.' });
      return;
    }
  }
  if (emailChanged) {
    db.prepare('UPDATE users SET email = ? WHERE id = ?').run(emailLc, id);
  }
  if (pwChange && parsed.data.newPassword) {
    const password_hash = await hashPassword(parsed.data.newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(password_hash, id);
  }
  const fresh = db
    .prepare('SELECT id, email, name, role FROM users WHERE id = ?')
    .get(id) as { id: string; email: string; name: string; role: string };
  const token = signToken({ sub: fresh.id, email: fresh.email, role: fresh.role });
  res.json({
    token,
    user: { id: fresh.id, email: fresh.email, name: fresh.name, role: fresh.role },
  });
};

router.patch('/me', requireAuth, updateMeHandler);
router.put('/me', requireAuth, updateMeHandler);
router.post('/me/update', requireAuth, updateMeHandler);

export default router;
