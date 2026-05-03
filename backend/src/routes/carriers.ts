import { Router } from 'express';
import { db } from '../db.js';
import type { AuthedRequest } from '../middleware/requireAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

type CarrierRow = {
  id: string;
  name: string;
  origin: string;
  destination: string;
  price_per_kg: number;
  rating: number;
  days_departure: string | null;
  tags: string | null;
};

/** Recherche par destination (et optionnellement origine) — authentifié */
router.get('/', requireAuth, (req: AuthedRequest, res) => {
  const dest = (req.query.destination as string | undefined)?.trim();
  const origin = (req.query.origin as string | undefined)?.trim();
  let sql = 'SELECT id, name, origin, destination, price_per_kg, rating, days_departure, tags FROM carriers WHERE active = 1';
  const params: string[] = [];
  if (dest) {
    sql += ' AND lower(destination) LIKE ?';
    params.push(`%${dest.toLowerCase()}%`);
  }
  if (origin) {
    sql += ' AND lower(origin) LIKE ?';
    params.push(`%${origin.toLowerCase()}%`);
  }
  sql += ' ORDER BY price_per_kg ASC';
  const rows = db.prepare(sql).all(...params) as CarrierRow[];
  res.json(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      origin: r.origin,
      destination: r.destination,
      pricePerKg: r.price_per_kg,
      rating: r.rating,
      daysDeparture: r.days_departure,
      tags: r.tags ? r.tags.split(',') : [],
    }))
  );
});

router.get('/:id', requireAuth, (req, res) => {
  const row = db
    .prepare(
      'SELECT id, name, origin, destination, price_per_kg, rating, days_departure, tags FROM carriers WHERE id = ? AND active = 1'
    )
    .get(req.params.id) as CarrierRow | undefined;
  if (!row) {
    res.status(404).json({ message: 'Transporteur introuvable' });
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
  });
});

export default router;
