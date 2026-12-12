import { AppError } from '../utils/errors.js';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({ body: req.body, params: req.params, query: req.query });
  if (!result.success) return next(new AppError(result.error.issues.map((issue) => `${issue.path.slice(1).join('.')}: ${issue.message}`).join('; '), 400, 'VALIDATION_ERROR'));
  req.validated = result.data;
  next();
};
