import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  try {
    req.user = jwt.verify(token, env.JWT_ACCESS_SECRET);
    next();
  } catch {
    throw new AppError('Invalid or expired access token.', 401, 'INVALID_TOKEN');
  }
});

export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
  next();
};
