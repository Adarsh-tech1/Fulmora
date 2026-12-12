import { randomUUID } from 'node:crypto';
import { Cart, CartItem, InventoryMovement, Order, OrderItem, Payment, Product, Seller, SellerListing, SellerOrder } from '../../models/index.js';
import { inTransaction, requireObjectId } from '../../utils/mongo.js';
import { AppError } from '../../utils/errors.js';

const id = (value) => value == null ? null : String(value?._id || value);
const roundMoney = (value) => Math.round(Number(value) * 100) / 100;

export function deriveParentStatus(statuses) {
  if (statuses.length && statuses.every((status) => status === 'CANCELLED')) return 'CANCELLED';
  if (statuses.every((status) => status === 'DELIVERED' || status === 'CANCELLED')) return 'DELIVERED';
  if (statuses.some((status) => status === 'SHIPPED' || status === 'DELIVERED')) return 'SHIPPED';
  if (statuses.some((status) => status === 'PROCESSING')) return 'PROCESSING';
  return 'PLACED';
}

async function restoreInventory(sellerOrder, orderId, session) {
  const items = await OrderItem.find({ seller_order_id: sellerOrder._id, listing_id: { $ne: null } }).session(session);
  for (const item of items) {
    await SellerListing.updateOne({ _id: item.listing_id }, { $inc: { stock_quantity: item.quantity } }, { session });
    await InventoryMovement.create([{
      listing_id: item.listing_id, change_quantity: item.quantity, reason: 'CANCELLATION', reference_id: orderId,
    }], { session });
  }
}

export const ordersRepository = {
  async checkout(userId, { address, paymentMethod }) {
    return inTransaction(async (session) => {
      const cart = await Cart.findOne({ user_id: requireObjectId(userId, 'user id') }).session(session);
      if (!cart) throw new AppError('Your cart is empty.', 400, 'EMPTY_CART');
      const cartItems = await CartItem.find({ cart_id: cart._id }).sort({ listing_id: 1 })
        .populate({ path: 'listing_id', populate: [{ path: 'seller_id' }, { path: 'product_id' }] })
        .session(session);
      if (!cartItems.length) throw new AppError('Your cart has no purchasable items.', 400, 'EMPTY_CART');
      const items = cartItems.map((cartItem) => ({
        cart_item_id: cartItem._id, quantity: cartItem.quantity, listing: cartItem.listing_id,
        seller: cartItem.listing_id?.seller_id, product: cartItem.listing_id?.product_id,
      }));
      if (items.some(({ listing, seller, product }) => !listing || !seller || !product ||
        listing.status !== 'ACTIVE' || seller.status !== 'APPROVED' || !product.active)) {
        throw new AppError('One or more cart offers are no longer available. Review your cart before checkout.', 409, 'OFFER_UNAVAILABLE');
      }
      for (const item of items) {
        if (item.quantity > item.listing.stock_quantity) {
          throw new AppError(`Not enough stock for ${item.product.name}.`, 409, 'INSUFFICIENT_STOCK');
        }
      }
      const subtotal = items.reduce((sum, item) => sum + roundMoney(item.listing.price * item.quantity), 0);
      const total = Number(subtotal.toFixed(2));
      const orderNumber = `FL-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;
      const paymentStatus = paymentMethod === 'MOCK' ? 'SIMULATED' : 'PENDING';
      const [order] = await Order.create([{
        user_id: requireObjectId(userId, 'user id'), order_number: orderNumber, payment_method: paymentMethod,
        payment_status: paymentStatus, subtotal: total, total, recipient_name: address.recipientName,
        phone: address.phone, address_line1: address.addressLine1, address_line2: address.addressLine2 || null,
        city: address.city, state: address.state, postal_code: address.postalCode, country: address.country,
      }], { session });
      const groups = new Map();
      for (const item of items) {
        const key = id(item.seller._id);
        const group = groups.get(key) || { seller: item.seller, items: [], subtotal: 0, commission: 0 };
        const lineTotal = roundMoney(item.listing.price * item.quantity);
        group.items.push({ ...item, lineTotal });
        group.subtotal += lineTotal;
        group.commission += lineTotal * Number(item.seller.commission_rate) / 100;
        groups.set(key, group);
      }
      for (const group of groups.values()) {
        const [sellerOrder] = await SellerOrder.create([{
          order_id: order._id, seller_id: group.seller._id, subtotal: Number(group.subtotal.toFixed(2)),
          commission_amount: Number(group.commission.toFixed(2)),
        }], { session });
        const orderItems = [];
        for (const item of group.items) {
          orderItems.push({
            seller_order_id: sellerOrder._id, listing_id: item.listing._id,
            product_name: item.product.name, sku: item.listing.sku, quantity: item.quantity,
            unit_price: item.listing.price, line_total: item.lineTotal,
          });
          const updated = await SellerListing.findOneAndUpdate(
            { _id: item.listing._id, stock_quantity: { $gte: item.quantity } },
            { $inc: { stock_quantity: -item.quantity } }, { new: true, session },
          );
          if (!updated) throw new AppError(`Not enough stock for ${item.product.name}.`, 409, 'INSUFFICIENT_STOCK');
          await InventoryMovement.create([{
            listing_id: item.listing._id, change_quantity: -item.quantity, reason: 'ORDER', reference_id: order._id,
          }], { session });
        }
        await OrderItem.create(orderItems, { session });
      }
      await Payment.create([{
        order_id: order._id, provider: paymentMethod, status: paymentStatus,
        amount: total, idempotency_key: `checkout:${order._id}`,
      }], { session });
      await CartItem.deleteMany({ cart_id: cart._id }, { session });
      return {
        id: id(order._id), orderNumber, status: 'PLACED', paymentMethod, paymentStatus,
        subtotal: total, total, sellerCount: groups.size,
      };
    });
  },
  async listForCustomer(userId) {
    const orders = await Order.find({ user_id: requireObjectId(userId, 'user id') }).sort({ created_at: -1 }).lean();
    return orders.map((order) => ({
      id: id(order._id), order_number: order.order_number, status: order.status,
      payment_method: order.payment_method, payment_status: order.payment_status,
      total: order.total, created_at: order.created_at,
    }));
  },
  async getForCustomer(userId, orderId) {
    const order = await Order.findOne({
      _id: requireObjectId(orderId, 'order id'), user_id: requireObjectId(userId, 'user id'),
    }).lean();
    if (!order) return null;
    const sellerOrders = await SellerOrder.find({ order_id: order._id }).populate('seller_id', 'business_name').lean();
    const output = await Promise.all(sellerOrders.map(async (sellerOrder) => ({
      id: id(sellerOrder._id), status: sellerOrder.status, subtotal: sellerOrder.subtotal,
      commission_amount: sellerOrder.commission_amount, business_name: sellerOrder.seller_id?.business_name,
      items: (await OrderItem.find({ seller_order_id: sellerOrder._id }).lean()).map((item) => ({
        product_name: item.product_name, sku: item.sku, quantity: item.quantity,
        unit_price: item.unit_price, line_total: item.line_total,
      })),
    })));
    return {
      id: id(order._id), order_number: order.order_number, status: order.status,
      payment_method: order.payment_method, payment_status: order.payment_status,
      subtotal: order.subtotal, shipping_total: order.shipping_total, total: order.total,
      created_at: order.created_at, sellerOrders: output,
    };
  },
  async cancel(userId, orderId) {
    return inTransaction(async (session) => {
      const order = await Order.findOne({
        _id: requireObjectId(orderId, 'order id'), user_id: requireObjectId(userId, 'user id'),
      }).session(session);
      if (!order) throw new AppError('Order not found.', 404, 'NOT_FOUND');
      if (order.status !== 'PLACED') throw new AppError('Only newly placed orders can be cancelled in this MVP.', 409, 'ORDER_NOT_CANCELLABLE');
      const sellerOrders = await SellerOrder.find({ order_id: order._id }).session(session);
      for (const sellerOrder of sellerOrders) {
        if (sellerOrder.status !== 'CANCELLED') await restoreInventory(sellerOrder, order._id, session);
      }
      await SellerOrder.updateMany({ order_id: order._id }, { $set: { status: 'CANCELLED' } }, { session });
      order.status = 'CANCELLED';
      await order.save({ session });
      return { cancelled: true };
    });
  },
  async sellerOrders(userId) {
    const seller = await Seller.findOne({ user_id: requireObjectId(userId, 'user id') }).select('_id').lean();
    if (!seller) return [];
    const rows = await SellerOrder.find({ seller_id: seller._id }).populate('order_id', 'order_number').sort({ created_at: -1 }).lean();
    return rows.map((row) => ({
      id: id(row._id), order_id: id(row.order_id?._id), status: row.status, subtotal: row.subtotal,
      commission_amount: row.commission_amount, created_at: row.created_at, order_number: row.order_id?.order_number,
    }));
  },
  async updateSellerStatus(userId, sellerOrderId, status) {
    return inTransaction(async (session) => {
      const seller = await Seller.findOne({ user_id: requireObjectId(userId, 'user id') }).select('_id').session(session);
      const sellerOrder = seller && await SellerOrder.findOne({
        _id: requireObjectId(sellerOrderId, 'seller order id'), seller_id: seller._id,
      }).session(session);
      if (!sellerOrder) throw new AppError('Seller order not found.', 404, 'NOT_FOUND');
      const allowed = {
        PLACED: ['PROCESSING', 'CANCELLED'], PROCESSING: ['SHIPPED', 'CANCELLED'],
        SHIPPED: ['DELIVERED'], DELIVERED: [], CANCELLED: [],
      };
      if (!allowed[sellerOrder.status].includes(status)) {
        throw new AppError(`Cannot change order status from ${sellerOrder.status} to ${status}.`, 409, 'INVALID_ORDER_TRANSITION');
      }
      const order = await Order.findById(sellerOrder.order_id).session(session);
      if (status === 'CANCELLED') await restoreInventory(sellerOrder, order._id, session);
      sellerOrder.status = status;
      await sellerOrder.save({ session });
      const statuses = await SellerOrder.find({ order_id: order._id }).select('status').session(session).lean();
      order.status = deriveParentStatus(statuses.map((row) => row.status));
      await order.save({ session });
      return { id: id(sellerOrder._id), status };
    });
  },
};
