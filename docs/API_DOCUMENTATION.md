# API documentation

Local base URL: `http://localhost:4000/api/v1`. Responses use `{ "success": true, "data": ... }` or `{ "success": false, "error": { "code": "...", "message": "..." } }`. Authenticated routes expect `Authorization: Bearer <short-lived-access-token>`. Login/registration/refresh also rotate an HttpOnly `fulmora_refresh` cookie. Request bodies are Zod-validated; money is calculated by the server.

## Public

| Method and route | Inputs | Purpose |
|---|---|---|
| `GET /products?search=&category=&sort=newest&page=1&limit=12` | Query; sort: `newest`, `price_asc`, `price_desc`; limit max 48 | Live, paginated catalog with lowest active offer and seller count. |
| `GET /products/:id` | Numeric product ID or slug | Product details and offers from approved sellers, sorted by price. |
| `GET /categories` | — | Category list. |
| `GET /sellers/:id` | Approved seller numeric ID | Public seller profile. |

## Authentication and profile

| Method and route | Access / body |
|---|---|
| `POST /auth/register` | Public: `{name,email,password}`; password 10–72 chars. Creates a customer; returns access token and profile. |
| `POST /auth/login` | Public: `{email,password}`. |
| `POST /auth/refresh` | Refresh cookie; rotates and consumes the previous token. |
| `POST /auth/logout` | Clears/revokes refresh cookie. |
| `GET /auth/profile` | Authenticated. |
| `PUT /auth/profile` | Authenticated: `{name,email}`. |

## Customer project, cart and order

| Method and route | Access / body |
|---|---|
| `GET /projects` | Customer's projects. |
| `POST /projects` | `{name,projectType,lengthM,widthM,heightM,budget?}`; project types: `bedroom`, `kitchen`, `office`, `living-room`, `bathroom`, `diy`. |
| `GET /projects/:id` or `/projects/:id/shopping-list` | Owner only; returns editable requirements, matching product/offers and estimate disclaimer. |
| `PUT /projects/:projectId/items/:itemId` | Owner only: `{quantity?}` and/or `{listingId?}`. |
| `GET /cart` | Customer's live cart and server-priced subtotal. |
| `POST /cart/items` | `{listingId,quantity}`; checks approved seller, active offer and stock. |
| `PUT /cart/items/:id` | `{quantity}`; cart owner and stock check. |
| `DELETE /cart/items/:id` | Cart owner only. |
| `POST /checkout/quote` | Current cart quote plus supported payment options. |
| `POST /checkout` | `{address:{recipientName,phone,addressLine1,addressLine2?,city,state,postalCode,country?},paymentMethod:"COD"|"MOCK"}`. Uses a MongoDB transaction and current offer prices/stock. |
| `GET /orders` / `GET /orders/:id` | Customer's own parent orders and seller-specific groups. |
| `POST /orders/:id/cancel` | Owner; only parent orders still in `PLACED` state. Restores stock transactionally. |

`MOCK` is a local **no-charge simulation** recorded as `SIMULATED`, not a provider charge or proof of payment. COD is `PENDING` until actual collection outside this MVP.

## Seller

| Method and route | Access / body |
|---|---|
| `POST /sellers/register` | Authenticated customer: business name/type, phone, address, optional GSTIN; starts `PENDING`. |
| `GET /sellers/me/profile`, `/sellers/me/dashboard`, `/sellers/me/listings`, `/sellers/me/orders` | Owner only. |
| `POST /sellers/me/listings` | Approved seller: `{productId,sku,price,stockQuantity}` for an existing catalog product. |
| `PUT /sellers/me/listings/:id` | Approved owner only: `{price,stockQuantity,status:"ACTIVE"|"INACTIVE"}`; price, status and stock change atomically. |
| `PUT /sellers/me/listings/:id/stock` | Approved owner only: `{stockQuantity}`; an inventory movement is appended. |
| `GET /seller/orders` | Authenticated; records are filtered by seller ownership. |
| `PUT /seller/orders/:id/status` | Owner only: `{status:"PROCESSING"|"SHIPPED"|"DELIVERED"|"CANCELLED"}`; only allowed forward transitions are accepted. |

New sellers cannot publish or process orders before approval. There is no self-service admin approval endpoint or screen; approval is deliberately not exposed publicly.

## Health, errors and unimplemented contracts

`GET /health` pings MongoDB; database failure returns 503. Checkout and other transactional flows require a MongoDB replica set. Common HTTP errors: 400 validation, 401 missing/expired authentication, 403 disallowed seller state, 404 missing/non-owned resources, 409 duplicate/ineligible stock/order transition, 429 auth rate limit, 500 sanitized unexpected failure, 503 database health failure.

Razorpay order creation/signature verification, payment webhook, refunds, addresses CRUD, wishlist, shipment provider, return, review, admin analytics/moderation, payout, commissions management, search suggestions and email routes are **not implemented**. They are intentionally omitted rather than represented as successful/functional.

## Postman

Import `postman/FULMORA_API_COLLECTION.json`. Set collection `baseUrl`; call Register or Login, copy `data.accessToken` into `accessToken`, and then exercise catalog/project/cart/checkout/order and seller endpoints. For cookie refresh, keep the Postman cookie jar enabled.
