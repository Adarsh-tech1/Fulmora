import mongoose from "mongoose";

const { Schema } = mongoose;
const objectId = Schema.Types.ObjectId;
const timestamps = {
  timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
};
const enumField = (values, defaultValue) => ({
  type: String,
  enum: values,
  default: defaultValue,
  required: true,
});

export const User =
  mongoose.models.User ||
  mongoose.model(
    "User",
    new Schema(
      {
        name: { type: String, required: true, trim: true, maxlength: 120 },
        email: {
          type: String,
          required: true,
          trim: true,
          lowercase: true,
          maxlength: 254,
          unique: true,
          index: true,
        },
        password_hash: { type: String, required: true, select: false },
        role: enumField(["CUSTOMER", "ADMIN", "SUPER_ADMIN"], "CUSTOMER"),
        status: enumField(["ACTIVE", "SUSPENDED"], "ACTIVE"),
        email_verified_at: { type: Date, default: null },
      },
      timestamps,
    ),
  );

export const RefreshToken =
  mongoose.models.RefreshToken ||
  mongoose.model(
    "RefreshToken",
    new Schema(
      {
        user_id: { type: objectId, ref: "User", required: true, index: true },
        token_hash: { type: String, required: true, unique: true },
        expires_at: { type: Date, required: true, index: true },
      },
      timestamps,
    ),
  );

export const UserAddress =
  mongoose.models.UserAddress ||
  mongoose.model(
    "UserAddress",
    new Schema(
      {
        user_id: { type: objectId, ref: "User", required: true, index: true },
        label: { type: String, required: true, default: "Home", maxlength: 60 },
        recipient_name: { type: String, required: true, maxlength: 120 },
        phone: { type: String, required: true, maxlength: 30 },
        address_line1: { type: String, required: true, maxlength: 255 },
        address_line2: { type: String, default: null, maxlength: 255 },
        city: { type: String, required: true, maxlength: 100 },
        state: { type: String, required: true, maxlength: 100 },
        postal_code: { type: String, required: true, maxlength: 20 },
        country: {
          type: String,
          required: true,
          default: "India",
          maxlength: 80,
        },
        is_default: { type: Boolean, default: false },
      },
      timestamps,
    ),
  );

export const Seller =
  mongoose.models.Seller ||
  mongoose.model(
    "Seller",
    new Schema(
      {
        user_id: { type: objectId, ref: "User", required: true, unique: true },
        business_name: { type: String, required: true, maxlength: 180 },
        business_type: { type: String, required: true, maxlength: 80 },
        phone: { type: String, required: true, maxlength: 30 },
        address: { type: String, required: true, maxlength: 500 },
        gstin: { type: String, default: null, maxlength: 20 },
        status: enumField(
          ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"],
          "PENDING",
        ),
        commission_rate: {
          type: Number,
          min: 0,
          max: 100,
          default: 10,
          required: true,
        },
      },
      timestamps,
    ),
  );

export const Category =
  mongoose.models.Category ||
  mongoose.model(
    "Category",
    new Schema(
      {
        name: { type: String, required: true, maxlength: 120 },
        slug: { type: String, required: true, maxlength: 140, unique: true },
        description: { type: String, default: null, maxlength: 500 },
      },
      timestamps,
    ),
  );

export const Product =
  mongoose.models.Product ||
  mongoose.model(
    "Product",
    new Schema(
      {
        category_id: {
          type: objectId,
          ref: "Category",
          required: true,
          index: true,
        },
        name: { type: String, required: true, maxlength: 180, index: true },
        slug: { type: String, required: true, maxlength: 200, unique: true },
        description: { type: String, required: true },
        brand: { type: String, default: null, maxlength: 120 },
        unit: { type: String, required: true, default: "each", maxlength: 40 },
        image_url: { type: String, default: null, maxlength: 1000 },
        active: { type: Boolean, default: true, required: true },
      },
      timestamps,
    ),
  );

export const SellerListing =
  mongoose.models.SellerListing ||
  mongoose.model(
    "SellerListing",
    new Schema(
      {
        seller_id: { type: objectId, ref: "Seller", required: true },
        product_id: { type: objectId, ref: "Product", required: true },
        sku: { type: String, required: true, maxlength: 80 },
        price: { type: Number, required: true, min: 0 },
        compare_at_price: { type: Number, default: null, min: 0 },
        stock_quantity: { type: Number, required: true, min: 0, default: 0 },
        low_stock_threshold: {
          type: Number,
          required: true,
          min: 0,
          default: 5,
        },
        status: enumField(["ACTIVE", "INACTIVE"], "ACTIVE"),
      },
      timestamps,
    ),
  );

export const InventoryMovement =
  mongoose.models.InventoryMovement ||
  mongoose.model(
    "InventoryMovement",
    new Schema(
      {
        listing_id: {
          type: objectId,
          ref: "SellerListing",
          required: true,
          index: true,
        },
        change_quantity: { type: Number, required: true },
        reason: enumField(["INITIAL", "ADJUSTMENT", "ORDER", "CANCELLATION"]),
        reference_id: { type: objectId, default: null },
      },
      timestamps,
    ),
  );

export const CustomerProject =
  mongoose.models.CustomerProject ||
  mongoose.model(
    "CustomerProject",
    new Schema(
      {
        user_id: { type: objectId, ref: "User", required: true, index: true },
        name: { type: String, required: true, maxlength: 160 },
        project_type: {
          type: String,
          required: true,
          enum: [
            "bedroom",
            "kitchen",
            "office",
            "living-room",
            "bathroom",
            "diy",
          ],
          maxlength: 80,
        },
        length_m: { type: Number, required: true, min: 0 },
        width_m: { type: Number, required: true, min: 0 },
        height_m: { type: Number, required: true, min: 0 },
        budget: { type: Number, default: null, min: 0 },
        status: enumField(["PLANNING", "SHOPPING", "COMPLETED"], "PLANNING"),
      },
      timestamps,
    ),
  );

export const ProjectItem =
  mongoose.models.ProjectItem ||
  mongoose.model(
    "ProjectItem",
    new Schema(
      {
        project_id: {
          type: objectId,
          ref: "CustomerProject",
          required: true,
          index: true,
        },
        product_id: { type: objectId, ref: "Product", default: null },
        selected_listing_id: {
          type: objectId,
          ref: "SellerListing",
          default: null,
        },
        requirement_name: { type: String, required: true, maxlength: 140 },
        quantity: { type: Number, required: true, min: 0.000001 },
        unit: { type: String, required: true, default: "each", maxlength: 40 },
        user_edited: { type: Boolean, default: false },
      },
      timestamps,
    ),
  );

export const Cart =
  mongoose.models.Cart ||
  mongoose.model(
    "Cart",
    new Schema(
      {
        user_id: { type: objectId, ref: "User", required: true, unique: true },
      },
      timestamps,
    ),
  );

export const CartItem =
  mongoose.models.CartItem ||
  mongoose.model(
    "CartItem",
    new Schema(
      {
        cart_id: { type: objectId, ref: "Cart", required: true },
        listing_id: { type: objectId, ref: "SellerListing", required: true },
        quantity: { type: Number, required: true, min: 1 },
      },
      timestamps,
    ),
  );

export const Order =
  mongoose.models.Order ||
  mongoose.model(
    "Order",
    new Schema(
      {
        user_id: { type: objectId, ref: "User", required: true, index: true },
        order_number: { type: String, required: true, unique: true },
        status: enumField(
          ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
          "PLACED",
        ),
        payment_method: enumField(["COD", "MOCK"]),
        payment_status: enumField(
          ["PENDING", "SIMULATED", "PAID", "FAILED", "REFUNDED"],
          "PENDING",
        ),
        subtotal: { type: Number, required: true, min: 0 },
        shipping_total: { type: Number, required: true, default: 0, min: 0 },
        total: { type: Number, required: true, min: 0 },
        recipient_name: { type: String, required: true, maxlength: 120 },
        phone: { type: String, required: true, maxlength: 30 },
        address_line1: { type: String, required: true, maxlength: 255 },
        address_line2: { type: String, default: null, maxlength: 255 },
        city: { type: String, required: true, maxlength: 100 },
        state: { type: String, required: true, maxlength: 100 },
        postal_code: { type: String, required: true, maxlength: 20 },
        country: { type: String, required: true, maxlength: 80 },
      },
      timestamps,
    ),
  );

export const SellerOrder =
  mongoose.models.SellerOrder ||
  mongoose.model(
    "SellerOrder",
    new Schema(
      {
        order_id: { type: objectId, ref: "Order", required: true },
        seller_id: { type: objectId, ref: "Seller", required: true },
        status: enumField(
          ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
          "PLACED",
        ),
        subtotal: { type: Number, required: true, min: 0 },
        commission_amount: { type: Number, required: true, default: 0, min: 0 },
        shipping_amount: { type: Number, required: true, default: 0, min: 0 },
      },
      timestamps,
    ),
  );

export const OrderItem =
  mongoose.models.OrderItem ||
  mongoose.model(
    "OrderItem",
    new Schema(
      {
        seller_order_id: {
          type: objectId,
          ref: "SellerOrder",
          required: true,
          index: true,
        },
        listing_id: { type: objectId, ref: "SellerListing", default: null },
        product_name: { type: String, required: true, maxlength: 180 },
        sku: { type: String, required: true, maxlength: 80 },
        quantity: { type: Number, required: true, min: 1 },
        unit_price: { type: Number, required: true, min: 0 },
        line_total: { type: Number, required: true, min: 0 },
      },
      timestamps,
    ),
  );

export const Payment =
  mongoose.models.Payment ||
  mongoose.model(
    "Payment",
    new Schema(
      {
        order_id: {
          type: objectId,
          ref: "Order",
          required: true,
          unique: true,
        },
        provider: enumField(["COD", "MOCK"]),
        status: enumField([
          "PENDING",
          "SIMULATED",
          "PAID",
          "FAILED",
          "REFUNDED",
        ]),
        amount: { type: Number, required: true, min: 0 },
        idempotency_key: {
          type: String,
          required: true,
          maxlength: 100,
          unique: true,
        },
      },
      timestamps,
    ),
  );

export const Review =
  mongoose.models.Review ||
  mongoose.model(
    "Review",
    new Schema(
      {
        user_id: { type: objectId, ref: "User", required: true },
        product_id: { type: objectId, ref: "Product", required: true },
        order_id: { type: objectId, ref: "Order", default: null },
        rating: { type: Number, required: true, min: 1, max: 5 },
        title: { type: String, trim: true, maxlength: 120 },
        body: { type: String, trim: true, maxlength: 2000 },
        status: enumField(["PENDING", "APPROVED", "REJECTED"], "PENDING"),
      },
      timestamps,
    ),
  );

Seller.schema.index({ status: 1 });
SellerListing.schema.index({ seller_id: 1, sku: 1 }, { unique: true });
SellerListing.schema.index({ seller_id: 1, product_id: 1 }, { unique: true });
SellerListing.schema.index({ product_id: 1, status: 1, price: 1 });
SellerListing.schema.index({ seller_id: 1, status: 1 });
CustomerProject.schema.index({ user_id: 1, created_at: -1 });
CartItem.schema.index({ cart_id: 1, listing_id: 1 }, { unique: true });
Order.schema.index({ user_id: 1, created_at: -1 });
SellerOrder.schema.index({ order_id: 1, seller_id: 1 }, { unique: true });
SellerOrder.schema.index({ seller_id: 1, created_at: -1 });
Review.schema.index({ user_id: 1, product_id: 1 }, { unique: true });

export const allModels = [
  User,
  RefreshToken,
  UserAddress,
  Seller,
  Category,
  Product,
  SellerListing,
  InventoryMovement,
  CustomerProject,
  ProjectItem,
  Cart,
  CartItem,
  Order,
  SellerOrder,
  OrderItem,
  Payment,
  Review,
];
