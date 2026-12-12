export class AppError extends Error {
  constructor(message, status = 400, code = 'BAD_REQUEST') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const asyncHandler = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
export const success = (res, data, status = 200) => res.status(status).json({ success: true, data });

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const duplicate = error.code === 11000;
  const databaseUnavailable = error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError' ||
    ['ECONNREFUSED', 'ETIMEDOUT'].includes(error.code);
  const status = duplicate
    ? 409
    : databaseUnavailable
      ? 503
      : Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error('[FULMORA_ERROR]', {
      method: req.method,
      path: req.originalUrl,
      code: error.code || 'INTERNAL_ERROR',
    });
  } else {
    console.warn('[FULMORA_REQUEST_ERROR]', {
      method: req.method,
      path: req.originalUrl,
      status,
      code: error.code || 'BAD_REQUEST',
    });
  }
  const message = duplicate
    ? 'A record with the provided unique value already exists.'
    : databaseUnavailable
      ? 'The database is temporarily unavailable.'
      : status >= 500 ? 'An unexpected error occurred.' : error.message;
  return res.status(status).json({
    success: false,
    error: { code: duplicate ? 'CONFLICT' : databaseUnavailable ? 'DATABASE_UNAVAILABLE' : error.code || 'INTERNAL_ERROR', message }
  });
}
