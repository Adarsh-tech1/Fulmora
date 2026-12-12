import { asyncHandler, success } from '../../utils/errors.js';
import { ordersService } from './orders.service.js';

export const ordersController = {
  quote: asyncHandler(async (req, res) => {
    const { cartRepository } = await import('../cart/cart.repository.js');
    return success(res, { quote: await cartRepository.list(req.user.sub), paymentMethods: ['COD', 'MOCK'], mockDisclaimer: 'MOCK is a development-only no-charge simulation; it is not a payment provider.' });
  }),
  checkout: asyncHandler(async (req, res) => success(res, { order: await ordersService.checkout(req.user.sub, req.validated.body) }, 201)),
  list: asyncHandler(async (req, res) => success(res, { orders: await ordersService.list(req.user.sub) })),
  get: asyncHandler(async (req, res) => success(res, { order: await ordersService.get(req.user.sub, req.params.id) })),
  cancel: asyncHandler(async (req, res) => success(res, await ordersService.cancel(req.user.sub, req.params.id))),
  sellerList: asyncHandler(async (req, res) => success(res, { orders: await ordersService.sellerOrders(req.user.sub) })),
  sellerStatus: asyncHandler(async (req, res) => success(res, { order: await ordersService.updateSellerStatus(req.user.sub, req.params.id, req.validated.body.status) }))
};
