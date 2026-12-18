import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';
import riderRoutes from './routes/rider.js';
import { services } from './db.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  throw new Error('Set JWT_SECRET in .env to a random value at least 24 characters long.');
}
const app = express();
const port = Number(process.env.PORT) || 3000;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-origin' } }));
app.use(express.json({ limit: '30kb' }));
app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`));
  next();
});
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }), authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/rider', riderRoutes);
app.get('/api/services', (req, res) => res.json({ data: services }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'FreshWash API' }));
app.use('/api', (req, res) => res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` }));
// Never expose server source, SQLite files, dependencies, or environment files as static assets.
app.use(['/server', '/data', '/node_modules'], (req, res) => res.status(404).end());
app.use(express.static(root, { extensions: ['html'], dotfiles: 'deny', index: 'index.html' }));
app.use((req, res) => res.status(404).sendFile(path.join(root, 'index.html')));
app.use((error, req, res, next) => {
  console.error(error);
  const status = Number(error.status) || 500;
  res.status(status).json({ error: status === 500 ? 'An unexpected server error occurred.' : error.message });
});
app.listen(port, () => console.log(`FreshWash is running at http://localhost:${port}`));
