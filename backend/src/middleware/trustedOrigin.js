import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const origins = new Set(env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()));

export function requireTrustedOrigin(req, res, next) {
  const origin = req.get('origin');
  if (origin && !origins.has(origin)) return next(new AppError('Untrusted request origin.', 403, 'UNTRUSTED_ORIGIN'));
  next();
}
