import { CustomerProject, InventoryMovement, Order, OrderItem, Product, Seller, SellerListing, SellerOrder, User } from '../../models/index.js';
import { inTransaction, requireObjectId } from '../../utils/mongo.js';
import { AppError } from '../../utils/errors.js';

const id = (value) => String(value?._id || value);
const sellerView = (seller) => seller && ({
  id: id(seller._id), business_name: seller.business_name, business_type: seller.business_type,
  phone: seller.phone, address: seller.address, gstin: seller.gstin, status: seller.status,
  commission_rate: seller.commission_rate, created_at: seller.created_at,
});

export const sellersRepository = {
  async register(userId, input) {
    const seller = await Seller.create({
      user_id: requireObjectId(userId, 'user id'), business_name: input.businessName,
      business_type: input.businessType, phone: input.phone, address: input.address, gstin: input.gstin || null,
    });
    return String(seller._id);
  },
  async getByUser(userId) {
    return sellerView(await Seller.findOne({ user_id: requireObjectId(userId, 'user id') }).lean());
  },
  async getPublic(sellerId) {
    const seller = await Seller.findOne({ _id: requireObjectId(sellerId, 'seller id'), status: 'APPROVED' }).lean();
    return seller && {
      id: id(seller._id), business_name: seller.business_name, business_type: seller.business_type,
      status: seller.status, created_at: seller.created_at,
    };
  },
  async listListings(sellerId) {
    const listings = await SellerListing.find({ seller_id: requireObjectId(sellerId, 'seller id') })
      .populate('product_id', 'name').sort({ created_at: -1 }).lean();
    return listings.map((listing) => ({
      id: id(listing._id), product_id: id(listing.product_id?._id || listing.product_id),
      product_name: listing.product_id?.name, sku: listing.sku, price: listing.price,
      stock_quantity: listing.stock_quantity, status: listing.status,
    }));
  },
  async createListing(sellerId, input) {
    return inTransaction(async (session) => {
      const product = await Product.findOne({ _id: requireObjectId(input.productId, 'product id'), active: true }).session(session);
      if (!product) throw new AppError('Product not found.', 404, 'NOT_FOUND');
      const [listing] = await SellerListing.create([{
        seller_id: requireObjectId(sellerId, 'seller id'), product_id: product._id,
        sku: input.sku, price: input.price, stock_quantity: input.stockQuantity,
      }], { session });
      if (input.stockQuantity) {
        await InventoryMovement.create([{
          listing_id: listing._id, change_quantity: input.stockQuantity, reason: 'INITIAL',
        }], { session });
      }
      return String(listing._id);
    });
  },
  async updateStock(sellerId, listingId, quantity) {
    return inTransaction(async (session) => {
      const filter = { _id: requireObjectId(listingId, 'listing id'), seller_id: requireObjectId(sellerId, 'seller id') };
      const listing = await SellerListing.findOne(filter).session(session);
      if (!listing) throw new AppError('Listing not found.', 404, 'NOT_FOUND');
      const delta = quantity - listing.stock_quantity;
      listing.stock_quantity = quantity;
      await listing.save({ session });
      if (delta) await InventoryMovement.create([{
        listing_id: listing._id, change_quantity: delta, reason: 'ADJUSTMENT',
      }], { session });
    });
  },
  async updateListing(sellerId, listingId, { price, status, stockQuantity }) {
    return inTransaction(async (session) => {
      const filter = { _id: requireObjectId(listingId, 'listing id'), seller_id: requireObjectId(sellerId, 'seller id') };
      const listing = await SellerListing.findOne(filter).session(session);
      if (!listing) throw new AppError('Listing not found.', 404, 'NOT_FOUND');
      const change = stockQuantity - listing.stock_quantity;
      listing.price = price;
      listing.status = status;
      listing.stock_quantity = stockQuantity;
      await listing.save({ session });
      if (change) await InventoryMovement.create([{
        listing_id: listing._id, change_quantity: change, reason: 'ADJUSTMENT',
      }], { session });
    });
  },
  async dashboard(sellerId) {
    const sellerObjectId = requireObjectId(sellerId, 'seller id');
    const listings = await SellerListing.find({ seller_id: sellerObjectId }).select('stock_quantity low_stock_threshold').lean();
    const sellerOrders = await SellerOrder.find({ seller_id: sellerObjectId }).sort({ created_at: -1 }).limit(10)
      .populate('order_id', 'order_number').lean();
    const orders = await Promise.all(sellerOrders.map(async (sellerOrder) => ({
      id: id(sellerOrder._id), status: sellerOrder.status, subtotal: sellerOrder.subtotal,
      created_at: sellerOrder.created_at, order_number: sellerOrder.order_id?.order_number,
      item_count: await OrderItem.countDocuments({ seller_order_id: sellerOrder._id }),
    })));
    return { products: listings.length, low_stock: listings.filter((item) => item.stock_quantity <= item.low_stock_threshold).length, orders };
  },
};
