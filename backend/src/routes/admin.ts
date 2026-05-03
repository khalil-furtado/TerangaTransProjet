import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import type { AuthedRequest } from '../middleware/requireAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { syncTrackingEventsForStatus, type OrderStatus } from '../orderTrackingSync.js';
import { zodErrorMessage } from '../zodMessages.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/stats', (_req, res) => {
  const users = (db.prepare(`SELECT COUNT(*) as c FROM users`).get() as { c: number }).c;
  const carriers = (db.prepare(`SELECT COUNT(*) as c FROM carriers WHERE active = 1`).get() as { c: number }).c;
  const orders = (db.prepare(`SELECT COUNT(*) as c FROM orders`).get() as { c: number }).c;
  const byStatus = db
    .prepare(`SELECT status, COUNT(*) as c FROM orders GROUP BY status`)
    .all() as { status: string; c: number }[];
  res.json({
    users,
    carriers,
    orders,
    ordersByStatus: Object.fromEntries(byStatus.map((x) => [x.status, x.c])),
  });
});

router.get('/users', (_req, res) => {
  const rows = db
    .prepare(`SELECT id, email, name, role, created_at, phone FROM users ORDER BY created_at DESC`)
    .all() as Array<{
      id: string;
      email: string;
      name: string;
      role: string;
      created_at: string;
      phone: string | null;
    }>;
  res.json(
    rows.map((r) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      role: r.role,
      createdAt: r.created_at,
      phone: r.phone,
    }))
  );
});

router.get('/carriers', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.origin, c.destination, c.price_per_kg, c.active, c.owner_user_id, u.email as owner_email, u.phone as owner_phone
       FROM carriers c
       LEFT JOIN users u ON u.id = c.owner_user_id
       ORDER BY c.name`
    )
    .all() as Array<{
      id: string;
      name: string;
      origin: string;
      destination: string;
      price_per_kg: number;
      active: number;
      owner_user_id: string | null;
      owner_email: string | null;
      owner_phone: string | null;
    }>;
  res.json(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      origin: r.origin,
      destination: r.destination,
      pricePerKg: r.price_per_kg,
      active: Boolean(r.active),
      ownerUserId: r.owner_user_id,
      ownerEmail: r.owner_email,
      ownerPhone: r.owner_phone,
    }))
  );
});

const patchCarrierSchema = z.object({
  active: z.boolean().optional(),
  ownerUserId: z.string().uuid().nullable().optional(),
});

router.patch('/carriers/:id', (req, res) => {
  const parsed = patchCarrierSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const id = req.params.id;
  const exists = db.prepare(`SELECT id FROM carriers WHERE id = ?`).get(id);
  if (!exists) {
    res.status(404).json({ message: 'Transporteur introuvable' });
    return;
  }
  const b = parsed.data;
  if (b.ownerUserId !== undefined) {
    if (b.ownerUserId === null) {
      db.prepare(`UPDATE carriers SET owner_user_id = NULL WHERE id = ?`).run(id);
    } else {
      const u = db.prepare(`SELECT id FROM users WHERE id = ?`).get(b.ownerUserId);
      if (!u) {
        res.status(400).json({ message: 'Utilisateur propriétaire introuvable' });
        return;
      }
      db.prepare(`UPDATE carriers SET owner_user_id = ? WHERE id = ?`).run(b.ownerUserId, id);
    }
  }
  if (b.active !== undefined) {
    db.prepare(`UPDATE carriers SET active = ? WHERE id = ?`).run(b.active ? 1 : 0, id);
  }
  res.json({ ok: true });
});

router.get('/orders', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT o.id, o.tracking_number, o.status, o.price_total, o.weight_kg, o.created_at,
              o.destination_city, c.name as carrier_name, u.email as client_email, u.name as client_name
       FROM orders o
       JOIN carriers c ON c.id = o.carrier_id
       JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC`
    )
    .all() as Array<{
      id: string;
      tracking_number: string;
      status: string;
      price_total: number;
      weight_kg: number;
      created_at: string;
      destination_city: string;
      carrier_name: string;
      client_email: string;
      client_name: string;
    }>;
  res.json(
    rows.map((r) => ({
      id: r.id,
      trackingNumber: r.tracking_number,
      status: r.status,
      priceTotal: r.price_total,
      weightKg: r.weight_kg,
      createdAt: r.created_at,
      destination: r.destination_city,
      carrierName: r.carrier_name,
      clientEmail: r.client_email,
      clientName: r.client_name,
    }))
  );
});

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']),
});

router.patch('/orders/:id/status', (req, res) => {
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const id = req.params.id;
  const o = db.prepare(`SELECT id FROM orders WHERE id = ?`).get(id);
  if (!o) {
    res.status(404).json({ message: 'Commande introuvable' });
    return;
  }
  const st = parsed.data.status as OrderStatus;
  db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(st, id);
  syncTrackingEventsForStatus(id, st);
  res.json({ ok: true, status: st });
});

router.get('/orders/:id/tracking', (req, res) => {
  const id = req.params.id;
  const order = db
    .prepare(
      `SELECT o.id, o.tracking_number, o.status, o.destination_city, c.name as carrier_name, o.created_at
       FROM orders o JOIN carriers c ON c.id = o.carrier_id WHERE o.id = ?`
    )
    .get(id) as
    | {
        id: string;
        tracking_number: string;
        status: string;
        destination_city: string;
        carrier_name: string;
        created_at: string;
      }
    | undefined;
  if (!order) {
    res.status(404).json({ message: 'Commande introuvable' });
    return;
  }
  const events = db
    .prepare(
      `SELECT sort_index, title, description, location, occurred_at, done
       FROM tracking_events WHERE order_id = ? ORDER BY sort_index ASC`
    )
    .all(order.id) as Array<{
      sort_index: number;
      title: string;
      description: string | null;
      location: string | null;
      occurred_at: string | null;
      done: number;
    }>;
  res.json({
    trackingNumber: order.tracking_number,
    status: order.status,
    destination: order.destination_city,
    carrierName: order.carrier_name,
    createdAt: order.created_at,
    events: events.map((e) => ({
      sortIndex: e.sort_index,
      title: e.title,
      description: e.description,
      location: e.location,
      occurredAt: e.occurred_at,
      done: Boolean(e.done),
    })),
  });
});

export default router;
