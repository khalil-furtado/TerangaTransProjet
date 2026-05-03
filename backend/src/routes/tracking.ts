import { Router } from 'express';
import { db } from '../db.js';
import type { AuthedRequest } from '../middleware/requireAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

/** Suivi : client (propriétaire), transporteur (commande sur son profil), ou admin */
router.get('/:trackingNumber', requireAuth, (req: AuthedRequest, res) => {
  const tn = req.params.trackingNumber.trim().toUpperCase();
  const role = req.user!.role;
  const uid = req.user!.sub;
  const sqlBase = `SELECT o.id, o.tracking_number, o.status, o.destination_city, o.created_at,
              c.name as carrier_name
       FROM orders o
       JOIN carriers c ON c.id = o.carrier_id
       WHERE o.tracking_number = ?`;
  let order:
    | {
        id: string;
        tracking_number: string;
        status: string;
        destination_city: string;
        created_at: string;
        carrier_name: string;
      }
    | undefined;
  if (role === 'admin') {
    order = db.prepare(sqlBase).get(tn) as typeof order;
  } else if (role === 'carrier') {
    order = db
      .prepare(`${sqlBase} AND c.owner_user_id = ?`)
      .get(tn, uid) as typeof order;
  } else {
    order = db
      .prepare(`${sqlBase} AND o.user_id = ?`)
      .get(tn, uid) as typeof order;
  }
  if (!order) {
    res.status(404).json({ message: 'Commande introuvable ou accès refusé' });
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
