# System architecture

## Overview

The MVP is a **modular monolith**: a React/Vite SPA calls a versioned Express REST API, and the API owns business rules and MongoDB document access through shared Mongoose models. The app has separate customer and seller experiences in one frontend. Admin is a future architecture boundary, not a shipped operational interface.

```mermaid
flowchart LR
  Browser[React customer + seller SPA] -->|HTTPS in production / JSON + refresh cookie| API[Express /api/v1]
  API --> Auth[Auth module]
  API --> Catalog[Catalog module]
  API --> Projects[Project planning module]
  API --> Cart[Cart module]
  API --> Seller[Seller module]
  API --> Orders[Checkout and order module]
  Auth --> Mongo[(MongoDB / Mongoose)]
  Catalog --> Mongo
  Projects --> Mongo
  Cart --> Mongo
  Seller --> Mongo
  Orders --> Mongo
  Orders -. future verified provider adapter .-> Payment[Payment provider - not connected]
  Seller -. future shipping adapter .-> Shipping[Shipping provider - not connected]
```

## Backend boundaries

`backend/src/modules/<domain>/` separates routes, input validation, controllers, services and repositories. Controllers translate HTTP; services enforce business policy; repositories use Mongoose models and MongoDB sessions. `middleware/auth.js` authenticates and enforces roles; seller ownership is enforced in repository predicates bound to the authenticated user. `utils/errors.js` formats consistent sanitized JSON errors.

Implemented domains: auth, catalog/categories, seller registration/listings/inventory summary/order status, customer projects, persistent cart, checkout and orders. No admin moderation endpoints exist. Admin roles in the schema are architectural identifiers only; there is no public admin-account creation flow.

## Frontend boundaries

`frontend/src/features/` contains auth, catalog, project, cart, order and seller experiences. TanStack Query loads live API data; Axios handles bearer access tokens and refresh-cookie rotation. There is no local mock-product fallback. Tailwind tokens and reusable cards/forms/layout live under `components/` and `styles.css`.

## Authorization and lifecycle

- Public catalog/category/product and approved seller-profile reads do not require a login.
- Customer-owned projects/cart/orders are scoped by the signed access token subject.
- Seller actions resolve a seller account using the signed-in user ID; every listing/order mutation also includes that seller's ObjectId in the MongoDB predicate.
- Only an approved seller may manage offers or orders. Seller approval must be handled through a trusted, out-of-band local database action until an admin workflow exists.
- Administrative roles cannot be assigned during public registration.

## Operational decisions

- `MONGODB_URI` selects MongoDB. The API waits for a successful connection before listening.
- `/health` pings MongoDB and returns HTTP 503 when the database is unavailable.
- `npm run db:init` initializes model indexes. Multi-document transactional workflows require a MongoDB replica set.
- No external payment, shipping, storage or email integration is configured in this MVP.
