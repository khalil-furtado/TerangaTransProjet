import { initDb } from './db.js';
import { seedCarriersIfEmpty } from './seedCarriers.js';

initDb();
seedCarriersIfEmpty();
console.log('Base initialisée.');
