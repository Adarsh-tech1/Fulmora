import { AppError } from '../../utils/errors.js';
import { ordersRepository } from './orders.repository.js';

export const ordersService = {
  checkout: (userId, input) => ordersRepository.checkout(userId, input),
  list: (userId) => ordersRepository.listForCustomer(userId),
  async get(userId, id) {
    const order = await ordersRepository.getForCustomer(userId, id);
    if (!order) throw new AppError('Order not found.', 404, 'NOT_FOUND');
    return order;
  },
  cancel: (userId, id) => ordersRepository.cancel(userId, id),
  sellerOrders: (userId) => ordersRepository.sellerOrders(userId),
  updateSellerStatus: (userId, id, status) => ordersRepository.updateSellerStatus(userId, id, status)
};
