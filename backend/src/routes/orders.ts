import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import type { AuthedRequest } from '../middleware/requireAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { zodErrorMessage } from '../zodMessages.js';

const router = Router();

function nextTrackingNumber(): string {
  const year = new Date().getFullYear();
  const last = db
    .prepare(
      `SELECT tracking_number FROM orders WHERE tracking_number LIKE ? ORDER BY tracking_number DESC LIMIT 1`
    )
    .get(`TT-${year}-%`) as { tracking_number: string } | undefined;
  let n = 1;
  if (last?.tracking_number) {
    const part = last.tracking_number.split('-').pop();
    const parsed = parseInt(part || '0', 10);
    if (!Number.isNaN(parsed)) n = parsed + 1;
  }
  return `TT-${year}-${String(n).padStart(3, '0')}`;
}

function defaultTrackingEvents(orderId: string) {
  const steps = [
    ['Commande confirmée', 'En attente de prise en charge par le transporteur', 'Dakar, Sénégal', 0],
    ['Colis collecté', '', '', 1],
    ['En transit international', '', '', 2],
    ['En douane', '', '', 3],
    ['Livré', '', '', 4],
  ];
  const ins = db.prepare(
    `INSERT INTO tracking_events (id, order_id, sort_index, title, description, location, occurred_at, done)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const [title, desc, loc, idx] of steps) {
    ins.run(
      randomUUID(),
      orderId,
      idx,
      title,
      desc || null,
      loc || null,
      idx === 0 ? new Date().toISOString() : null,
      idx === 0 ? 1 : 0
    );
  }
}

const trim = (v: unknown) => (typeof v === 'string' ? v.trim() : v);

/** Accepte un nombre JSON ou une chaîne « 5 » / « 5,5 » (certains clients envoient du texte). */
function preprocessWeight(v: unknown): number {
  if (v === '' || v == null) return Number.NaN;
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (s === '') return Number.NaN;
  return parseFloat(s);
}

const createOrderSchema = z.object({
  carrierId: z
    .preprocess((v) => (typeof v === 'string' ? v.trim() : v), z.string().min(1))
    .refine(
      (s) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s),
      { message: 'L’identifiant du transporteur n’est pas au bon format. Rechargez la page et resélectionnez le transporteur.' }
    ),
  originCity: z.preprocess(trim, z.string().min(1, { message: 'Indiquez la ville d’enlèvement.' })),
  destinationCity: z.preprocess(trim, z.string().min(1, { message: 'Indiquez la ville de livraison.' })),
  weightKg: z.preprocess(
    preprocessWeight,
    z.custom<number>(
      (n) => typeof n === 'number' && Number.isFinite(n) && n > 0,
      {
        message:
          'Indiquez un poids en kilogrammes supérieur à 0 (ex. 2, 5 ou 5,5). Utilisez un point ou une virgule pour les décimales.',
      }
    )
  ),
  packageType: z.preprocess((v) => (v == null || v === '' ? undefined : trim(v)), z.string().optional()),
  description: z.preprocess((v) => (v == null || v === '' ? undefined : trim(v)), z.string().optional()),
  recipientName: z.preprocess(trim, z.string().min(1, { message: 'Indiquez le nom complet du destinataire.' })),
  recipientPhone: z.preprocess(
    trim,
    z
      .string()
      .min(5, { message: 'Le numéro de téléphone est trop court (indicatif inclus, ex. +221 77 123 45 67).' })
  ),
  recipientAddress: z.preprocess(
    trim,
    z
      .string()
      .min(5, { message: 'L’adresse de livraison est trop courte : indiquez rue, code postal et ville.' })
  ),
});

router.post('/', requireAuth, requireRole('client', 'admin', 'carrier'), (req: AuthedRequest, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const userId = req.user!.sub;
  const c = db
    .prepare('SELECT id, price_per_kg FROM carriers WHERE id = ? AND active = 1')
    .get(parsed.data.carrierId) as { id: string; price_per_kg: number } | undefined;
  if (!c) {
    res.status(400).json({
      message:
        'Ce transporteur n’existe pas, n’est plus proposé ou a été désactivé. Rechargez la liste et choisissez un autre profil.',
    });
    return;
  }
  const base = c.price_per_kg * parsed.data.weightKg;
  const fees = Math.round(base * 0.05);
  const priceTotal = Math.round(base + fees);
  const orderId = randomUUID();
  const tracking = nextTrackingNumber();
  db.prepare(
    `INSERT INTO orders (
      id, user_id, carrier_id, tracking_number, origin_city, destination_city,
      weight_kg, price_total, package_type, description,
      recipient_name, recipient_phone, recipient_address, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
  ).run(
    orderId,
    userId,
    c.id,
    tracking,
    parsed.data.originCity,
    parsed.data.destinationCity,
    parsed.data.weightKg,
    priceTotal,
    parsed.data.packageType ?? null,
    parsed.data.description ?? null,
    parsed.data.recipientName,
    parsed.data.recipientPhone,
    parsed.data.recipientAddress
  );
  defaultTrackingEvents(orderId);
  res.status(201).json({
    id: orderId,
    trackingNumber: tracking,
    priceTotal,
    status: 'pending',
  });
});

router.get('/mine', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.sub;
  const rows = db
    .prepare(
      `SELECT o.id, o.tracking_number, o.destination_city, o.status, o.price_total, o.weight_kg, o.created_at,
              c.name as carrier_name
       FROM orders o JOIN carriers c ON c.id = o.carrier_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`
    )
    .all(userId) as Array<{
      id: string;
      tracking_number: string;
      destination_city: string;
      status: string;
      price_total: number;
      weight_kg: number;
      created_at: string;
      carrier_name: string;
    }>;
  res.json(
    rows.map((r) => ({
      id: r.id,
      trackingNumber: r.tracking_number,
      destination: r.destination_city,
      status: r.status,
      priceTotal: r.price_total,
      weightKg: r.weight_kg,
      createdAt: r.created_at,
      carrierName: r.carrier_name,
    }))
  );
});

export default router;
