# FULMORA Project Plan (Draft)

## Goal

Build a runnable minimum viable multi-vendor marketplace for home-improvement and
interior-design products, following the supplied FULMORA architecture.

## Proposed stack

- Frontend: React, Vite, and JavaScript
- Backend: Node.js and Express
- Database: MySQL 8+ (InnoDB, utf8mb4) with ordered SQL migrations
- API: REST, documented in Postman and `docs/API_DOCUMENTATION.md`

## MVP scope

- Customer registration, sign-in, and account profile
- Browse and search product catalog; browse categories and curated projects
- Product details, wishlist, and shopping cart
- Checkout using a clearly labeled mock payment flow; create and view orders
- Seller registration/profile and a basic seller dashboard to manage listings and
  view orders
- Admin functionality is limited to the architecture scaffold; no operational
  admin workflows in this MVP
- No live payment, shipping-provider, or payout integrations

## Architecture and deliverables

Keep the requested top-level `frontend/`, `backend/`, `database/`, `postman/`,
and `docs/` layout. Organize frontend code under the supplied `src/app`,
`components`, `features`, `hooks`, `layouts`, `lib`, `routes`, `services`,
`store`, and `utils` areas. Organize backend code under `src/config`,
`database`, `middlewares`, `modules`, `jobs`, `integrations`, and `utils`.
Use focused modules for auth, users, sellers, catalog, projects, cart, checkout,
orders, and the supporting listed domains.

Deliver a local-development setup, environment examples without secrets, SQL
migrations, idempotent category seeds and an opt-in local demo seed, API collection, and the
requested system architecture, database design, business workflow, and
deployment documentation.

## Acceptance criteria

1. The frontend and backend start locally using documented commands.
2. MySQL 8+ schema can be created from the ordered migration runner. Do not run
   the schema bootstrap entrypoint in addition to the migrations.
3. Customer and seller MVP flows use live API data rather than mock frontend
   records.
4. Cart checkout creates an order through the mock payment flow.
5. Relevant backend tests and frontend build/type checks pass.
6. External payment, shipping, and payout integrations are not represented as
   completed or production-ready.

## Delivery sequence

1. Scaffold the agreed structure, app entry points, configuration, and local
   development instructions.
2. Implement database schema and API modules for authentication, catalog,
   cart, checkout, orders, and seller listings.
3. Connect the customer and seller frontend flows to the API.
4. Add focused tests, API examples, and architecture documentation; run the
   available build and test commands.

## Reconciliation and implementation authorization

The original draft used PostgreSQL, but the supplied FULMORA master
requirements explicitly require MySQL 8+. This implementation follows MySQL
exclusively and does not use MongoDB. The user explicitly requested the complete
MVP implementation in this workspace, so the former "do not implement until
approval" draft gate is superseded by that instruction. Delivered scope and
limitations are tracked in `docs/PROJECT_STATUS.md`.
