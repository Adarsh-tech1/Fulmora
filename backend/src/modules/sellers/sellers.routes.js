import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/errors.js';
import { sellersController } from './sellers.controller.js';
import { listingSchema, sellerRegistrationSchema, stockSchema, updateListingSchema } from './sellers.validation.js';

export const sellersRoutes = Router();
sellersRoutes.get('/:id', sellersController.publicProfile);
sellersRoutes.use(requireAuth);
sellersRoutes.post('/register', validate(sellerRegistrationSchema), sellersController.register);
sellersRoutes.get('/me/profile', sellersController.profile);
sellersRoutes.get('/me/dashboard', sellersController.dashboard);
sellersRoutes.get('/me/listings', sellersController.listings);
sellersRoutes.post('/me/listings', validate(listingSchema), sellersController.createListing);
sellersRoutes.put('/me/listings/:id', validate(updateListingSchema), sellersController.updateListing);
sellersRoutes.put('/me/listings/:id/stock', validate(stockSchema), sellersController.updateStock);
sellersRoutes.get('/me/orders', asyncHandler(async (req, res) => {
  const { sellersService } = await import('./sellers.service.js');
  const data = await sellersService.dashboard(req.user.sub);
  res.json({ success: true, data: { orders: data.orders } });
}));
