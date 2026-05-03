import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import type { AuthedRequest } from '../middleware/requireAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { syncTrackingEventsForStatus, type OrderStatus } from '../orderTrackingSync.js';
import { zodErrorMessage } from '../zodMessages.js';

const router = Router();

router.use(requireAuth, requireRole('carrier'));

router.get('/me', (req: AuthedRequest, res) => {
  const row = db
    .prepare(
      `SELECT id, name, origin, destination, price_per_kg, rating, days_departure, tags, active
       FROM carriers WHERE owner_user_id = ?`
    )
    .get(req.user!.sub) as
    | {
        id: string;
        name: string;
        origin: string;
        destination: string;
        price_per_kg: number;
        rating: number;
        days_departure: string | null;
        tags: string | null;
        active: number;
      }
    | undefined;
  if (!row) {
    res.status(404).json({ message: 'Aucun profil transporteur lié à ce compte' });
    return;
  }
  res.json({
    id: row.id,
    name: row.name,
    origin: row.origin,
    destination: row.destination,
    pricePerKg: row.price_per_kg,
    rating: row.rating,
    daysDeparture: row.days_departure,
    tags: row.tags ? row.tags.split(',') : [],
    active: Boolean(row.active),
  });
});

const patchProfileSchema = z.object({
  name: z.string().min(2).optional(),
  origin: z.string().min(1).optional(),
  destination: z.string().min(1).optional(),
  pricePerKg: z.number().positive().optional(),
  daysDeparture: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

router.patch('/me', (req: AuthedRequest, res) => {
  const parsed = patchProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const row = db.prepare(`SELECT id FROM carriers WHERE owner_user_id = ?`).get(req.user!.sub) as
    | { id: string }
    | undefined;
  if (!row) {
    res.status(404).json({ message: 'Profil introuvable' });
    return;
  }
  const b = parsed.data;
  const cur = db
    .prepare(
      `SELECT name, origin, destination, price_per_kg, days_departure, tags FROM carriers WHERE id = ?`
    )
    .get(row.id) as {
      name: string;
      origin: string;
      destination: string;
      price_per_kg: number;
      days_departure: string | null;
      tags: string | null;
    };
  db.prepare(
    `UPDATE carriers SET name = ?, origin = ?, destination = ?, price_per_kg = ?, days_departure = ?, tags = ?
     WHERE id = ?`
  ).run(
    b.name ?? cur.name,
    b.origin ?? cur.origin,
    b.destination ?? cur.destination,
    b.pricePerKg ?? cur.price_per_kg,
    b.daysDeparture ?? cur.days_departure,
    b.tags ? b.tags.join(',') : cur.tags,
    row.id
  );
  res.json({ ok: true });
});

router.get('/orders', (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT o.id, o.tracking_number, o.origin_city, o.destination_city, o.status, o.price_total,
              o.weight_kg, o.created_at, o.recipient_name, u.name as client_name, u.email as client_email
       FROM orders o
       JOIN carriers c ON c.id = o.carrier_id
       JOIN users u ON u.id = o.user_id
       WHERE c.owner_user_id = ?
       ORDER BY o.created_at DESC`
    )
    .all(req.user!.sub) as Array<{
      id: string;
      tracking_number: string;
      origin_city: string;
      destination_city: string;
      status: string;
      price_total: number;
      weight_kg: number;
      created_at: string;
      recipient_name: string;
      client_name: string;
      client_email: string;
    }>;
  res.json(
    rows.map((r) => ({
      id: r.id,
      trackingNumber: r.tracking_number,
      origin: r.origin_city,
      destination: r.destination_city,
      status: r.status,
      priceTotal: r.price_total,
      weightKg: r.weight_kg,
      createdAt: r.created_at,
      recipientName: r.recipient_name,
      clientName: r.client_name,
      clientEmail: r.client_email,
    }))
  );
});

const statusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']),
});

router.patch('/orders/:id/status', (req: AuthedRequest, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const orderId = req.params.id;
  const order = db
    .prepare(
      `SELECT o.id FROM orders o
       JOIN carriers c ON c.id = o.carrier_id
       WHERE o.id = ? AND c.owner_user_id = ?`
    )
    .get(orderId, req.user!.sub) as { id: string } | undefined;
  if (!order) {
    res.status(404).json({ message: 'Commande introuvable' });
    return;
  }
  const st = parsed.data.status as OrderStatus;
  db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(st, orderId);
  syncTrackingEventsForStatus(orderId, st);
  res.json({ ok: true, status: st });
});

export default router;
