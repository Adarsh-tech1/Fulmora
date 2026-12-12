import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { errorHandler } from './utils/errors.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { catalogRoutes } from './modules/catalog/catalog.routes.js';
import { sellersRoutes } from './modules/sellers/sellers.routes.js';
import { projectsRoutes } from './modules/projects/projects.routes.js';
import { cartRoutes } from './modules/cart/cart.routes.js';
import { ordersRoutes } from './modules/orders/orders.routes.js';
import { isDatabaseReady } from './config/database.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()), credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }));
app.get('/health', async (req, res) => {
  if (await isDatabaseReady()) return res.json({ success: true, data: { status: 'ok', database: 'connected' } });
  return res.status(503).json({
    success: false,
    data: { status: 'degraded', database: 'unavailable', databaseError: { code: 'MONGODB_UNAVAILABLE' } },
  });
});
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', catalogRoutes);
app.use('/api/v1/sellers', sellersRoutes);
app.use('/api/v1/projects', projectsRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1', ordersRoutes);
app.use((req, res) => res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found.' } }));
app.use(errorHandler);
