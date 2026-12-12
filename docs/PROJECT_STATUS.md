# Project status

## Current database architecture

FULMORA's active backend uses MongoDB through Mongoose. SQL schema, migration, and seed files in `database/` are retained as legacy references and are not executed by the application. No SQL-to-MongoDB data migration has been performed; any MySQL records must be migrated separately if they need to be preserved in MongoDB.

The backend connects to the configured MongoDB instance and initializes model indexes at startup. The local MongoDB instance was reachable during verification, but it reports a standalone topology. Multi-document transactions therefore are not supported until MongoDB is configured as a replica set or replaced with a transaction-capable Atlas deployment.

## Implemented

- Mongoose models for users, sellers, categories, products, seller listings, inventory, carts, orders, payments, addresses, tokens, projects, and reviews.
- MongoDB-backed repositories for authentication, catalog, projects, sellers, carts, and orders.
- Express startup waits for MongoDB; `/health` reports database connectivity.
- JWT authentication with bcryptjs password hashing and rotating, hashed refresh tokens in an HttpOnly cookie.
- Development seed is opt-in and idempotent; existing accounts and catalog records are preserved.
- MongoDB index initialization uses `db:init`; SQL migration files are not invoked by active npm scripts.
- React/Vite frontend remains wired to the existing API; seller listing creation sends MongoDB ObjectIds as strings.

The app remains an MVP, not production-ready. Admin APIs/UI and review endpoints are not implemented, despite the presence of a Review model. Payment gateway verification, real refunds, shipping, taxes, seller payouts, and other features listed in the README are also incomplete.

## Verification

Verified in the current environment:

- `npm --prefix backend test`: **passed**, 4 test files and 28 tests.
- `npm run build`: **passed**. Vite emitted two non-fatal Rollup warnings about pure-annotation comments in the installed Zod dependency.
- `npm run db:init`: **passed** against the configured MongoDB database; model indexes are ready, and no SQL data was migrated.
- `node --check` over all 41 backend JavaScript source files: **passed**.
- `GET http://localhost:4000/health`: **HTTP 200**, MongoDB reported connected.
- Login request using an intentionally nonexistent account: **HTTP 401**, without a database error. This verifies the request reached the live API, not successful login.
- CORS preflight from `http://localhost:5173` to the login endpoint: **HTTP 204**, with the expected allowed origin.
- `GET http://localhost:5173/`: **HTTP 200**.
- Existing API and frontend processes were already listening during these checks; no duplicate servers were started.

Not verified:

- A live registration/login success flow or transactional cart, project, inventory, and checkout workflows. Those workflows require a replica set, and positive registration would create a persistent user.
- SQL-to-MongoDB data transfer. The legacy SQL files are preserved, and no existing SQL data was copied or deleted.
- Production deployment, load testing, or penetration testing.

## Next steps

1. Back up any existing SQL data and decide whether it needs to be migrated. The retained SQL files are not a data-conversion tool.
2. Configure MongoDB as a single-node replica set for local development, or use an Atlas deployment that supports transactions.
3. Set `MONGODB_URI` and a strong `JWT_ACCESS_SECRET` in `backend/.env`; never commit the file or share its values.
4. For each additional MongoDB environment, run `npm run db:init`; optionally run the documented development seed for local browsing data.
5. Test registration, seller approval, and transactional checkout against the configured environment. Admin approval APIs/UI remain to be implemented.
