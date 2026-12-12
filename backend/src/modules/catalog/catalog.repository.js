import mongoose from 'mongoose';
import { Category, Product, Seller, SellerListing } from '../../models/index.js';

const str = (value) => value == null ? null : String(value);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function productRow(product, listings) {
  const category = product.category_id;
  const liveListings = listings.filter((listing) => listing.product_id.equals(product._id) && listing.seller_id?.status === 'APPROVED');
  const prices = liveListings.map((listing) => listing.price);
  return {
    id: str(product._id), name: product.name, slug: product.slug, description: product.description,
    brand: product.brand, unit: product.unit, image_url: product.image_url,
    category: category?.name || null,
    lowest_price: prices.length ? Math.min(...prices) : null,
    seller_count: new Set(liveListings.map((listing) => str(listing.seller_id._id))).size,
    stock_quantity: liveListings.reduce((sum, listing) => sum + listing.stock_quantity, 0),
    created_at: product.created_at,
  };
}

export const catalogRepository = {
  async listProducts({ search = '', category, sort = 'newest', page = 1, limit = 12 } = {}) {
    const filter = { active: true };
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { brand: regex }];
    }
    if (category) {
      const categoryDoc = await Category.findOne({ slug: category }).lean();
      if (!categoryDoc) return [];
      filter.category_id = categoryDoc._id;
    }
    const products = await Product.find(filter).populate('category_id').lean();
    const ids = products.map(({ _id }) => _id);
    const listings = await SellerListing.find({ product_id: { $in: ids }, status: 'ACTIVE' })
      .populate({ path: 'seller_id', select: 'business_name status' }).lean();
    const rows = await Promise.all(products.map((product) => productRow(product, listings)));
    const direction = sort === 'price_asc' ? 1 : sort === 'price_desc' ? -1 : 0;
    if (direction) rows.sort((a, b) => {
      if (a.lowest_price == null || b.lowest_price == null) {
        return a.lowest_price == null && b.lowest_price == null ? 0 : a.lowest_price == null ? -direction : direction;
      }
      return direction * (a.lowest_price - b.lowest_price);
    });
    else rows.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    const start = (Number(page) - 1) * Number(limit);
    return rows.slice(start, start + Number(limit)).map(({ created_at, ...row }) => row);
  },
  async getProduct(idOrSlug) {
    const filter = { active: true, $or: [{ slug: idOrSlug }] };
    if (mongoose.isValidObjectId(idOrSlug)) filter.$or.push({ _id: idOrSlug });
    const product = await Product.findOne(filter).populate('category_id').lean();
    if (!product) return null;
    const offers = await SellerListing.find({ product_id: product._id, status: 'ACTIVE' })
      .populate({ path: 'seller_id', match: { status: 'APPROVED' }, select: 'business_name' })
      .sort({ price: 1 }).lean();
    return {
      id: str(product._id), name: product.name, slug: product.slug, description: product.description,
      brand: product.brand, unit: product.unit, image_url: product.image_url, category: product.category_id?.name || null,
      offers: offers.filter((offer) => offer.seller_id).map((offer) => ({
        listing_id: str(offer._id), sku: offer.sku, price: offer.price, compare_at_price: offer.compare_at_price,
        stock_quantity: offer.stock_quantity, seller_id: str(offer.seller_id._id), business_name: offer.seller_id.business_name,
      })),
    };
  },
  async categories() {
    return (await Category.find().sort({ name: 1 }).lean()).map((category) => ({
      id: str(category._id), name: category.name, slug: category.slug, description: category.description,
    }));
  },
};
