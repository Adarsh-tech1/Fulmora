import { Cart, CartItem, Product, Seller, SellerListing } from '../../models/index.js';
import { inTransaction, requireObjectId } from '../../utils/mongo.js';
import { AppError } from '../../utils/errors.js';

const id = (value) => String(value?._id || value);

async function getCart(userId, session) {
  const options = { upsert: true, new: true, setDefaultsOnInsert: true };
  if (session) options.session = session;
  return Cart.findOneAndUpdate(
    { user_id: requireObjectId(userId, 'user id') },
    { $setOnInsert: {} },
    options,
  );
}

export const cartRepository = {
  async list(userId) {
    const cart = await getCart(userId);
    const items = await CartItem.find({ cart_id: cart._id })
      .populate({ path: 'listing_id', populate: [{ path: 'product_id' }, { path: 'seller_id' }] })
      .sort({ created_at: 1 }).lean();
    const output = items.filter((item) => item.listing_id?.product_id && item.listing_id?.seller_id).map((item) => {
      const listing = item.listing_id;
      const product = listing.product_id;
      const seller = listing.seller_id;
      return {
        id: id(item._id), quantity: item.quantity, listing_id: id(listing._id), sku: listing.sku,
        price: listing.price, stock_quantity: listing.stock_quantity, listing_status: listing.status,
        product_id: id(product._id), product_active: product.active, product_name: product.name, image_url: product.image_url,
        seller_id: id(seller._id), business_name: seller.business_name, seller_status: seller.status,
      };
    });
    const subtotal = output.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const total = Number(subtotal.toFixed(2));
    return { items: output, subtotal: total, shipping: 0, total };
  },
  async add(userId, listingId, quantity) {
    return inTransaction(async (session) => {
      const listing = await SellerListing.findById(requireObjectId(listingId, 'listing id')).session(session);
      if (!listing || listing.status !== 'ACTIVE') throw new AppError('This offer is not available.', 404, 'LISTING_NOT_FOUND');
      const [seller, product] = await Promise.all([
        Seller.findById(listing.seller_id).session(session),
        Product.findById(listing.product_id).session(session),
      ]);
      if (!seller || seller.status !== 'APPROVED' || !product?.active) throw new AppError('This offer is not available.', 404, 'LISTING_NOT_FOUND');
      const cart = await getCart(userId, session);
      const item = await CartItem.findOne({ cart_id: cart._id, listing_id: listing._id }).session(session);
      if ((item?.quantity || 0) + quantity > listing.stock_quantity) throw new AppError('Requested quantity exceeds available stock.', 409, 'INSUFFICIENT_STOCK');
      if (item) {
        item.quantity += quantity;
        await item.save({ session });
      } else {
        await CartItem.create([{ cart_id: cart._id, listing_id: listing._id, quantity }], { session });
      }
    });
  },
  async update(userId, itemId, quantity) {
    const cart = await getCart(userId);
    const item = await CartItem.findOne({ _id: requireObjectId(itemId, 'cart item id'), cart_id: cart._id })
      .populate('listing_id');
    if (!item) throw new AppError('Cart item not found.', 404, 'CART_ITEM_NOT_FOUND');
    if (quantity > item.listing_id.stock_quantity) throw new AppError('Requested quantity exceeds available stock.', 409, 'INSUFFICIENT_STOCK');
    item.quantity = quantity;
    await item.save();
  },
  async remove(userId, itemId) {
    const cart = await getCart(userId);
    const result = await CartItem.deleteOne({ _id: requireObjectId(itemId, 'cart item id'), cart_id: cart._id });
    if (!result.deletedCount) throw new AppError('Cart item not found.', 404, 'CART_ITEM_NOT_FOUND');
  },
  async clear(userId, session) {
    const cart = await getCart(userId, session);
    await CartItem.deleteMany({ cart_id: cart._id }, { session });
  },
  async getCartId(userId) {
    return (await getCart(userId))._id;
  },
};
