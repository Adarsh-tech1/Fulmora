# Security

## Implemented controls

- bcrypt-compatible bcryptjs password hashes with work factor 12; passwords are limited to bcrypt's 72-byte input ceiling and are never selected in API responses.
- 15-minute default HS256 access JWT, configurable expiry, access secret minimum 32 chars; production refuses the insecure development default.
- Refresh tokens are 48 random bytes, stored only as SHA-256 digests, consumed on rotation, HttpOnly/SameSite=Lax cookies, and logout revocation. Set `COOKIE_SECURE=true` behind HTTPS in production.
- Mongoose schemas and query casting; user/project/cart/order scopes are derived from the verified token, never trusted request-supplied user IDs.
- Seller-owned writes include seller ownership in MongoDB filters; seller approval and offer status are checked before catalog/cart actions.
- Checkout uses a MongoDB transaction and conditional stock updates, rechecks stock and server-side listing prices, and writes order/suborders/inventory/payment together. Inventory movements are appended rather than silently rewritten. Transactions require a replica set.
- Zod body validation, Helmet defaults, JSON body size limit, allowlisted credentialed CORS, auth rate limiting, generic internal 500 responses and sanitized input errors.
- Refresh/logout endpoints reject browser requests carrying an `Origin` outside the configured frontend allowlist to limit cross-site cookie actions.
- Seed passwords are supplied locally, bcrypt-hashed, production seeding is blocked, and no secret-bearing `.env` is tracked.

## Boundaries and configuration

Set a unique `JWT_ACCESS_SECRET` (32+ random characters), protected `MONGODB_URI`, exact `FRONTEND_ORIGIN`, production `NODE_ENV`, and `COOKIE_SECURE=true`. Protect `.env`, use HTTPS, private database networking/TLS, least-privilege database account and encrypted backups. Never seed the demo account in production. Do not publish seller legal/bank documents; document upload is not implemented.

Access tokens are held in frontend module memory and refreshed via the HttpOnly cookie. CORS is not an authentication mechanism. SameSite=Lax plus Origin validation limits cross-site cookie actions; requests without an `Origin` header are still accepted for non-browser clients, so do not treat this as a general CSRF token framework. If authentication changes to cross-site cookies, add a deliberate CSRF token strategy and stricter cookie policy. Apply reverse-proxy rate limits and request logging/monitoring for deployment.

## Payment and commerce safety

There is no Razorpay/other gateway, verification/signature flow, webhook, actual charge, refund, tax, shipping, or seller settlement integration. `MOCK` stores status `SIMULATED` and never represents money received; do not enable it as a production payment option. COD orders stay `PENDING`. Product/offer price and inventory come from MongoDB, not the client.

Seller status updates are intentionally narrow. Seller cancellations restore stock only from allowed states. Settlement, review eligibility, returns and financial audit/ledger workflows need a separately reviewed design before production use.

## Security tests and remaining work

Focused unit tests cover project rules, auth, ObjectId validation, seller ownership and transaction behavior. No production security audit, webhook test or upload test has been executed. Add live MongoDB integration tests for concurrent checkout, token rotation/reuse, cross-seller access, transaction rollback, cookie/CSRF behavior and least-privilege before production.
