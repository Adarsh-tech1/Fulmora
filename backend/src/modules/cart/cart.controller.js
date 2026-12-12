import { asyncHandler, success } from '../../utils/errors.js';
import { cartService } from './cart.service.js';
export const cartController = {
  get: asyncHandler(async (req, res) => success(res, { cart: await cartService.get(req.user.sub) })),
  add: asyncHandler(async (req, res) => success(res, { cart: await cartService.add(req.user.sub, req.validated.body) }, 201)),
  update: asyncHandler(async (req, res) => success(res, { cart: await cartService.update(req.user.sub, req.params.id, req.validated.body.quantity) })),
  remove: asyncHandler(async (req, res) => success(res, { cart: await cartService.remove(req.user.sub, req.params.id) }))
};
