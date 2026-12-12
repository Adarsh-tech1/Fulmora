import { AppError, asyncHandler, success } from '../../utils/errors.js';
import { sellersService } from './sellers.service.js';

export const sellersController = {
  register: asyncHandler(async (req, res) => success(res, { seller: await sellersService.register(req.user.sub, req.validated.body) }, 201)),
  profile: asyncHandler(async (req, res) => success(res, { seller: await sellersService.profile(req.user.sub) })),
  publicProfile: asyncHandler(async (req, res) => {
    const seller = await sellersService.publicProfile(req.params.id);
    if (!seller) throw new AppError('Seller not found.', 404, 'NOT_FOUND');
    return success(res, { seller });
  }),
  dashboard: asyncHandler(async (req, res) => success(res, await sellersService.dashboard(req.user.sub))),
  listings: asyncHandler(async (req, res) => success(res, { listings: await sellersService.listings(req.user.sub) })),
  createListing: asyncHandler(async (req, res) => success(res, { listing: await sellersService.createListing(req.user.sub, req.validated.body) }, 201)),
  updateStock: asyncHandler(async (req, res) => {
    await sellersService.updateStock(req.user.sub, req.params.id, req.validated.body.stockQuantity);
    return success(res, { updated: true });
  }),
  updateListing: asyncHandler(async (req, res) => {
    await sellersService.updateListing(req.user.sub, req.params.id, req.validated.body);
    return success(res, { updated: true });
  })
};
