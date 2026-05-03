import { randomUUID } from 'node:crypto';
import { db } from './db.js';

const carriers: [string, string, string, number, number, string, string][] = [
  ['Trans Fatou Express', 'Dakar', 'Paris', 3500, 4.9, 'Lun, Mer, Ven', 'Express,Fragile'],
  ['Diallo Logistics GP', 'Dakar', 'Marseille', 2800, 4.7, 'Mar, Jeu', 'Économique,Vêtements'],
  ['Sall Transport GP', 'Saint-Louis', 'Paris', 3200, 4.8, 'Mer, Sam', 'Alimentaire,Frigorifique'],
  ['Ndoye Cargo International', 'Dakar', 'Barcelone', 3100, 4.5, 'Lun, Ven', 'Express,Électronique'],
  ['Mbaye International', 'Touba', 'Lyon', 2600, 4.6, 'Mar, Sam', 'Économique'],
  ['Cissé Express Diaspora', 'Thiès', 'Paris', 3800, 4.9, 'Mer, Ven', 'Express,Fragile'],
  ['Guèye Froid Transport', 'Ziguinchor', 'Bruxelles', 4200, 4.3, 'Jeu', 'Frigorifique'],
  ['Bâ Transport Kaolack', 'Kaolack', 'Paris', 2900, 4.7, 'Lun, Mar, Jeu', 'Économique'],
];

export function seedCarriersIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) as c FROM carriers').get() as { c: number };
  if (count.c > 0) return;
  const ins = db.prepare(
    `INSERT INTO carriers (id, name, origin, destination, price_per_kg, rating, days_departure, tags, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  for (const row of carriers) {
    ins.run(randomUUID(), ...row);
  }
}
