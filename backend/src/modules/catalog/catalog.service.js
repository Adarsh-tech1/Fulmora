import { AppError } from '../../utils/errors.js';
import { catalogRepository } from './catalog.repository.js';

export const catalogService = {
  list(query) { return catalogRepository.listProducts(query); },
  async get(id) {
    const product = await catalogRepository.getProduct(id);
    if (!product) throw new AppError('Product not found.', 404, 'NOT_FOUND');
    return product;
  },
  categories() { return catalogRepository.categories(); }
};
