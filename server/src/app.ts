import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import { AppError, errorHandler } from './errors.js';
import { getDailyRevenue } from './orders/order.controller.js';
import { orderRouter } from './orders/order.routes.js';

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ data: { status: connected ? 'ok' : 'unavailable' } });
});
app.use('/api/orders', orderRouter);
app.get('/api/reports/daily-revenue', getDailyRevenue);
app.use('/api', (_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'API không tồn tại.')));

// A production build is served by Express; development uses Vite's /api proxy.
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (existsSync(`${clientDist}/index.html`)) {
  app.use(express.static(clientDist));
  app.get('/{*path}', (_req, res) => res.sendFile(`${clientDist}/index.html`));
}

app.use((_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Đường dẫn không tồn tại.')));
app.use(errorHandler);
