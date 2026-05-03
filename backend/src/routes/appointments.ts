import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import type { AuthedRequest } from '../middleware/requireAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { zodErrorMessage } from '../zodMessages.js';

const router = Router();

const createSchema = z.object({
  carrierId: z.string().uuid().optional(),
  atIso: z.string().refine((s) => !Number.isNaN(Date.parse(s)), { message: 'Date invalide' }),
  slotTime: z.string().min(1),
  type: z.enum(['pickup', 'delivery']),
});

router.post('/', requireAuth, (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: zodErrorMessage(parsed.error) });
    return;
  }
  const { carrierId, atIso, slotTime, type } = parsed.data;
  if (carrierId) {
    const c = db.prepare('SELECT id FROM carriers WHERE id = ?').get(carrierId);
    if (!c) {
      res.status(400).json({
        message: 'Le transporteur sélectionné n’existe plus. Enlevez le choix du transporteur ou sélectionnez-en un autre.',
      });
      return;
    }
  }
  const id = randomUUID();
  db.prepare(
    `INSERT INTO appointments (id, user_id, carrier_id, at_iso, slot_time, type, status)
     VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`
  ).run(id, req.user!.sub, carrierId ?? null, atIso, slotTime, type);
  res.status(201).json({ id, status: 'confirmed' });
});

router.get('/mine', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT a.id, a.at_iso, a.slot_time, a.type, a.status, a.carrier_id, c.name as carrier_name
       FROM appointments a
       LEFT JOIN carriers c ON c.id = a.carrier_id
       WHERE a.user_id = ?
       ORDER BY a.at_iso ASC`
    )
    .all(req.user!.sub) as Array<{
      id: string;
      at_iso: string;
      slot_time: string;
      type: string;
      status: string;
      carrier_id: string | null;
      carrier_name: string | null;
    }>;
  res.json(
    rows.map((r) => ({
      id: r.id,
      atIso: r.at_iso,
      slotTime: r.slot_time,
      type: r.type,
      status: r.status,
      carrierId: r.carrier_id,
      carrierName: r.carrier_name,
    }))
  );
});

export default router;
