import { asyncHandler, success } from '../../utils/errors.js';
import { catalogService } from './catalog.service.js';

export const catalogController = {
  products: asyncHandler(async (req, res) => success(res, { products: await catalogService.list({
    search: req.query.search, category: req.query.category, sort: req.query.sort,
    page: Math.max(1, Number(req.query.page) || 1), limit: Math.min(48, Math.max(1, Number(req.query.limit) || 12))
  }) })),
  product: asyncHandler(async (req, res) => success(res, { product: await catalogService.get(req.params.id) })),
  categories: asyncHandler(async (req, res) => success(res, { categories: await catalogService.categories() }))
};
