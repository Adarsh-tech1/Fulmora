import { AppError } from '../../utils/errors.js';
import { sellersRepository } from './sellers.repository.js';

async function sellerFor(userId) {
  const seller = await sellersRepository.getByUser(userId);
  if (!seller) throw new AppError('Complete seller registration first.', 404, 'SELLER_NOT_FOUND');
  return seller;
}

export const sellersService = {
  async register(userId, input) {
    if (await sellersRepository.getByUser(userId)) throw new AppError('This account already has a seller profile.', 409, 'SELLER_EXISTS');
    await sellersRepository.register(userId, input);
    return sellersRepository.getByUser(userId);
  },
  profile(userId) { return sellerFor(userId); },
  publicProfile(id) { return sellersRepository.getPublic(id); },
  async dashboard(userId) { const seller = await sellerFor(userId); return { seller, ...(await sellersRepository.dashboard(seller.id)) }; },
  async listings(userId) { const seller = await sellerFor(userId); return sellersRepository.listListings(seller.id); },
  async createListing(userId, input) {
    const seller = await sellerFor(userId);
    if (seller.status !== 'APPROVED') throw new AppError('Listings can only be managed by approved sellers.', 403, 'SELLER_NOT_APPROVED');
    const id = await sellersRepository.createListing(seller.id, input);
    return { id };
  },
  async updateStock(userId, listingId, quantity) {
    const seller = await sellerFor(userId);
    if (seller.status !== 'APPROVED') throw new AppError('Seller account is not approved.', 403, 'SELLER_NOT_APPROVED');
    await sellersRepository.updateStock(seller.id, listingId, quantity);
  },
  async updateListing(userId, listingId, patch) {
    const seller = await sellerFor(userId);
    if (seller.status !== 'APPROVED') throw new AppError('Seller account is not approved.', 403, 'SELLER_NOT_APPROVED');
    await sellersRepository.updateListing(seller.id, listingId, patch);
  }
};
