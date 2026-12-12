import { cartRepository } from './cart.repository.js';
export const cartService = {
  get: (userId) => cartRepository.list(userId),
  add: async (userId, input) => { await cartRepository.add(userId, input.listingId, input.quantity); return cartRepository.list(userId); },
  update: async (userId, itemId, quantity) => { await cartRepository.update(userId, itemId, quantity); return cartRepository.list(userId); },
  remove: async (userId, itemId) => { await cartRepository.remove(userId, itemId); return cartRepository.list(userId); }
};
