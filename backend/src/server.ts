import express from 'express';
import cors from 'cors';
import { initDb } from './db.js';
import { runMigrations } from './migrations.js';
import { seedCarriersIfEmpty } from './seedCarriers.js';
import { seedAdminIfNeeded } from './bootstrapAdmin.js';
import authRoutes from './routes/auth.js';
import carriersRoutes from './routes/carriers.js';
import ordersRoutes from './routes/orders.js';
import appointmentsRoutes from './routes/appointments.js';
import trackingRoutes from './routes/tracking.js';
import carrierRoutes from './routes/carrier.js';
import adminRoutes from './routes/admin.js';

initDb();
runMigrations();
seedCarriersIfEmpty();

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/carriers', carriersRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/carrier', carrierRoutes);
app.use('/api/admin', adminRoutes);

const port = Number(process.env.PORT) || 3000;

void (async () => {
  await seedAdminIfNeeded();
  app.listen(port, () => {
    console.log(`API TerangaTrans sur http://localhost:${port}`);
    console.log(
      `[auth] Compte connecté : GET/PATCH/PUT /api/auth/me — POST /api/auth/me/update (redémarrer après mise à jour si « Cannot GET /me »).`
    );
  });
})();
