import { afterEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { allModels, Cart, CartItem, InventoryMovement, Order, OrderItem, Payment, SellerListing, SellerOrder, User } from '../src/models/index.js';
import { inTransaction, requireObjectId } from '../src/utils/mongo.js';
import { addCartItemSchema } from '../src/modules/cart/cart.validation.js';
import { listingSchema } from '../src/modules/sellers/sellers.validation.js';
import { sellersRepository } from '../src/modules/sellers/sellers.repository.js';
import { ordersRepository } from '../src/modules/orders/orders.repository.js';

afterEach(() => vi.restoreAllMocks());

describe('MongoDB ObjectId API validation', () => {
  it('defines all legacy entities plus reviews and excludes password hashes by default', () => {
    expect(allModels).toHaveLength(17);
    expect(User.schema.path('password_hash').options.select).toBe(false);
    expect(SellerListing.schema.indexes().some(([keys, options]) =>
      keys.seller_id === 1 && keys.product_id === 1 && options.unique)).toBe(true);
  });

  it('accepts ObjectId strings and rejects legacy numeric listing identifiers', () => {
    const listingId = new mongoose.Types.ObjectId().toString();
    expect(addCartItemSchema.safeParse({ body: { listingId, quantity: 1 } }).success).toBe(true);
    expect(addCartItemSchema.safeParse({ body: { listingId: 42, quantity: 1 } }).success).toBe(false);
    expect(listingSchema.safeParse({
      body: { productId: listingId, sku: 'SKU-1', price: 2, stockQuantity: 3 },
    }).success).toBe(true);
    expect(listingSchema.safeParse({
      body: { productId: 42, sku: 'SKU-1', price: 2, stockQuantity: 3 },
    }).success).toBe(false);
  });

  it('returns a client validation error for malformed path identifiers', () => {
    expect(() => requireObjectId('not-an-id', 'order id')).toThrow(
      expect.objectContaining({ status: 400, code: 'VALIDATION_ERROR' }),
    );
  });
});

describe('transaction wrapper and seller ownership', () => {
  it('executes transactional work through withTransaction and always closes the session', async () => {
    const session = {
      withTransaction: vi.fn(async (work) => work(session)),
      endSession: vi.fn(),
    };
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    const work = vi.fn(async () => 'committed');
    await expect(inTransaction(work)).resolves.toBe('committed');
    expect(session.withTransaction).toHaveBeenCalledOnce();
    expect(work).toHaveBeenCalledWith(session);
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('scopes seller stock changes to the authenticated seller ID', async () => {
    const sellerId = new mongoose.Types.ObjectId().toString();
    const listingId = new mongoose.Types.ObjectId().toString();
    const session = { withTransaction: async (work) => work(session), endSession: vi.fn() };
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    const listing = { stock_quantity: 5, save: vi.fn() };
    const sessionQuery = vi.fn().mockResolvedValue(listing);
    vi.spyOn(SellerListing, 'findOne').mockReturnValue({ session: sessionQuery });
    const movementCreate = vi.spyOn(InventoryMovement, 'create').mockResolvedValue([]);

    await sellersRepository.updateStock(sellerId, listingId, 9);

    expect(SellerListing.findOne).toHaveBeenCalledWith({
      _id: new mongoose.Types.ObjectId(listingId),
      seller_id: new mongoose.Types.ObjectId(sellerId),
    });
    expect(sessionQuery).toHaveBeenCalledWith(session);
    expect(listing.stock_quantity).toBe(9);
    expect(listing.save).toHaveBeenCalledWith({ session });
    expect(movementCreate).toHaveBeenCalledWith([expect.objectContaining({
      listing_id: listing._id, change_quantity: 4, reason: 'ADJUSTMENT',
    })], { session });
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('runs order creation, stock deduction, payment, and cart clearing in one transaction', async () => {
    const userId = new mongoose.Types.ObjectId();
    const cartId = new mongoose.Types.ObjectId();
    const listingId = new mongoose.Types.ObjectId();
    const sellerId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const sellerOrderId = new mongoose.Types.ObjectId();
    const productId = new mongoose.Types.ObjectId();
    const session = { withTransaction: vi.fn(async (work) => work(session)), endSession: vi.fn() };
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    vi.spyOn(Cart, 'findOne').mockReturnValue({ session: vi.fn().mockResolvedValue({ _id: cartId }) });
    vi.spyOn(CartItem, 'find').mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      session: vi.fn().mockResolvedValue([{
        _id: new mongoose.Types.ObjectId(), quantity: 2,
        listing_id: {
          _id: listingId, status: 'ACTIVE', price: 12.5, stock_quantity: 8, sku: 'SKU-1',
          seller_id: { _id: sellerId, status: 'APPROVED', commission_rate: 10 },
          product_id: { _id: productId, active: true, name: 'Paint' },
        },
      }]),
    });
    const orderCreate = vi.spyOn(Order, 'create').mockResolvedValue([{ _id: orderId }]);
    vi.spyOn(SellerOrder, 'create').mockResolvedValue([{ _id: sellerOrderId }]);
    const stockUpdate = vi.spyOn(SellerListing, 'findOneAndUpdate').mockResolvedValue({});
    const movementCreate = vi.spyOn(InventoryMovement, 'create').mockResolvedValue([]);
    const orderItemCreate = vi.spyOn(OrderItem, 'create').mockResolvedValue([]);
    const paymentCreate = vi.spyOn(Payment, 'create').mockResolvedValue([]);
    const clearCart = vi.spyOn(CartItem, 'deleteMany').mockResolvedValue({ deletedCount: 1 });

    await expect(ordersRepository.checkout(userId.toString(), {
      paymentMethod: 'COD',
      address: {
        recipientName: 'Customer', phone: '1234567890', addressLine1: '12 Example Street',
        city: 'Pune', state: 'Maharashtra', postalCode: '411001', country: 'India',
      },
    })).resolves.toMatchObject({ id: orderId.toString(), status: 'PLACED', total: 25, sellerCount: 1 });

    expect(session.withTransaction).toHaveBeenCalledOnce();
    expect(orderCreate).toHaveBeenCalledWith([expect.objectContaining({ user_id: userId, total: 25 })], { session });
    expect(stockUpdate).toHaveBeenCalledWith(
      { _id: listingId, stock_quantity: { $gte: 2 } }, { $inc: { stock_quantity: -2 } },
      { new: true, session },
    );
    expect(movementCreate).toHaveBeenCalledWith([expect.objectContaining({ change_quantity: -2, reason: 'ORDER' })], { session });
    expect(orderItemCreate).toHaveBeenCalledWith([expect.objectContaining({ seller_order_id: sellerOrderId, quantity: 2 })], { session });
    expect(paymentCreate).toHaveBeenCalledWith([expect.objectContaining({ order_id: orderId, status: 'PENDING' })], { session });
    expect(clearCart).toHaveBeenCalledWith({ cart_id: cartId }, { session });
    expect(session.endSession).toHaveBeenCalledOnce();
  });
});
