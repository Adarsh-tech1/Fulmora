# Database reference

Active database: MongoDB through Mongoose. `MONGODB_URI` selects the database. Active schemas and indexes are defined in `backend/src/models/index.js`; `npm run db:init` connects and initializes those indexes without dropping data.

The SQL files under `database/` are retained as a legacy reference only. They are not active application migrations, and no existing SQL data has been copied to MongoDB.

## MongoDB models

The active Mongoose models are `User`, `RefreshToken`, `UserAddress`, `Seller`, `Category`, `Product`, `SellerListing`, `InventoryMovement`, `CustomerProject`, `ProjectItem`, `Cart`, `CartItem`, `Order`, `SellerOrder`, `OrderItem`, `Payment`, and `Review`. They use MongoDB ObjectId references, timestamps, enum/field validation and unique indexes where required. `User.password_hash` is excluded from normal queries.

## Legacy SQL model map (reference only)

This table documents the previously used schema. It does not imply these SQL tables exist in MongoDB or that their rows have been migrated.

| Legacy table | Purpose and important columns | Constraints / relationships |
|---|---|---|
| `users` | Customer/seller-owner login identity: `name`, unique `email`, bcrypt `password_hash`, `role`, `status`, verification timestamp | Public registration assigns only `CUSTOMER`; seller users remain customers as well. |
| `refresh_tokens` | One-time refresh token SHA-256 digest and expiry | `user_id → users`; unique digest; token bytes are never stored. |
| `user_addresses` | Reusable recipient/contact/delivery address fields | `user_id → users`; customer checkout currently accepts an address inline rather than persisting it. |
| `sellers` | One store per user: business/contact, optional GSTIN, moderation status and commission rate | Unique `user_id → users`; seller status and rate checks. |
| `categories` | Catalog group and unique slug | Referenced by products. |
| `products` | Platform catalog identity, category, brand, unit and optional image URL | `category_id → categories`; unique slug. Seller offer data is separate. |
| `seller_listings` | Seller-specific offer: product, SKU, price, stock, status | `seller_id → sellers`, `product_id → products`; unique `(seller, SKU)` and `(seller, product)`. |
| `inventory_movements` | Append-only adjustment/order/cancellation quantity delta | `listing_id → seller_listings`; indexed by listing/time. |
| `customer_projects` | User project and room dimensions/budget | `user_id → users`; owner/time index. |
| `project_items` | Editable rule-generated requirement and optional catalog match/selected seller listing | Project cascades on delete; product/listing become null if removed; positive quantity check. |
| `carts` | One persistent cart per customer | Unique `user_id → users`. |
| `cart_items` | Listing and customer-selected quantity | Unique cart/listing pair; positive quantity; cart/listing FKs. |
| `orders` | Parent customer order, unique human-facing number, frozen delivery address, method/status and totals | `user_id → users`; history is retained. |
| `seller_orders` | Seller-owned suborder/status, gross subtotal and commission snapshot | Parent and seller FKs; one row per order/seller. |
| `order_items` | Product-name, SKU, unit-price, quantity and line-total snapshots | Suborder FK; listing is nullable so historical items survive listing removal. |
| `payments` | One order-level payment record, provider/method, status, amount and idempotency key | Unique order and idempotency key. `SIMULATED` explicitly is not payment confirmation. |

## MongoDB inventory and financial integrity

Checkout uses a MongoDB session transaction, conditional stock updates and database listing prices. It creates a parent order, seller suborders, historical order items, inventory movements and payment record together, and clears the cart in that transaction. Cancellation restores inventory and appends movements transactionally. Multi-document transactions require a MongoDB replica set; standalone MongoDB is insufficient.

`seller_orders.commission_amount` snapshots the seller's current commission rate for that seller's items at placement. This MVP does not provide commission rule management, seller ledgers, payout processing, taxes, discount allocation or partial refunds. Financial records and totals are not presented as a complete settlement ledger.

## Initialization and seed safety

`npm run db:init` connects to MongoDB and initializes model indexes. It does not run SQL, transfer legacy SQL data, or drop documents.

`npm run db:seed:demo` is a separate local-only script requiring `FULMORA_SEED_PASSWORD`; it bcrypt-hashes a new sample user, creates missing sample records only, and refuses production. It does not reset an existing sample account password or overwrite an existing seller profile.
