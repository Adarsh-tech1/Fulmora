# FULMORA

**Everything your next idea needs.** A project-first, multi-seller home-improvement marketplace MVP.

The backend uses MongoDB through Mongoose. SQL schema, migration, and seed files in `database/` are retained as a legacy reference and are not executed by the application. No SQL-to-MongoDB data migration has been performed.

## What works in this MVP

- Customer registration, sign-in, short-lived JWT access tokens and rotating, hashed refresh tokens in an HttpOnly cookie.
- Live catalog and category browsing, search, product offer comparison and seller-owned listings.
- Room projects with editable, clearly labeled rule-based material estimates and approved-seller offers.
- Persistent customer cart, server-priced multi-seller checkout, inventory locks and deductions, one parent order with seller suborders, COD and a no-charge development-only payment simulation.
- Customer order history/cancellation and seller-owned inventory/order state management.
- Mongoose models for the marketplace entities and an opt-in, idempotent local demo seller/catalog seed that preserves existing records.

The application is an MVP, **not production-ready**. Payment gateway verification, real payment/refunds, email workflows, KYC file storage, admin approval/moderation UI, real shipping, taxes, payouts, reviews, returns, wishlist, and the broader planned enterprise domains are not implemented. See [project status](docs/PROJECT_STATUS.md).

## Stack and layout

- `frontend/`: React 18, Vite, JavaScript, Tailwind, React Router, TanStack Query, Axios, React Hook Form/Zod.
- `backend/`: Node.js 20+, Express 4, ES modules, MongoDB/Mongoose, bcrypt-compatible bcryptjs, JWT, Zod, Helmet, CORS, rate limiting.
- `database/`: preserved legacy SQL migrations, seed, and schema bootstrap; they are not part of active backend scripts.
- `postman/`: importable Postman v2.1 API collection.
- `docs/`: architecture, workflows, API/security/deployment, schema references and honest delivery status.

## Prerequisites

- Node.js 20+ and npm.
- MongoDB Community Server or MongoDB Atlas.
- A MongoDB replica set for multi-document transactions. For local development, use a single-node replica set; standalone MongoDB instances can connect, but checkout, stock adjustments, project creation, and other transactional workflows will fail until transactions are supported.

## Local setup (PowerShell)

From `C:\Users\Adarsh\Desktop\New_Project`:

1. Start a MongoDB replica set, or configure a MongoDB Atlas deployment that supports transactions.
2. Install dependencies:

   ```powershell
   npm install
   npm --prefix backend install
   npm --prefix frontend install
   ```
3. Configure local environment:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   Copy-Item frontend\.env.example frontend\.env
   ```

   Edit `backend\.env`: set `MONGODB_URI` to the MongoDB connection string and replace `JWT_ACCESS_SECRET` with at least 32 random characters. Keep `.env` files local and never commit credentials.
4. Initialize MongoDB indexes:

   ```powershell
   npm run db:init
   ```

   `db:init` connects to MongoDB and initializes model indexes; it does not run SQL files, copy SQL data, or drop existing MongoDB data.
5. Optional local browsing data and seller login. This creates only missing sample records, never resets an existing account, seller, product, or offer, and is disabled in production:

   ```powershell
   $env:FULMORA_SEED_PASSWORD = Read-Host "Choose a unique local demo password (10+ characters)"
   npm --prefix backend run db:seed:demo
   Remove-Item Env:\FULMORA_SEED_PASSWORD
   ```

   Sample login: `seller@fulmora.local`, with the password supplied above on first account creation. The sample seller is approved solely to exercise local listing/cart/order flows. Its products use illustrative demo imagery, not verified product photography. **Never copy sample credentials/data into production.**
6. To restore the seven real category definitions retained in the legacy SQL seed, import the converted category-only file:

   ```powershell
   npm --prefix backend run db:import:catalog -- .\catalog-categories.from-legacy-seed.json
   ```

   These categories come from `database\seeds\001_categories.sql`; the file contains no products, sellers, prices, or stock.
7. For temporary browsing visuals only, import the clearly labeled sample products (no seller offers or prices):

   ```powershell
   npm --prefix backend run db:import:catalog -- .\catalog-demo.sample.json
   ```

   This sample content is fake and must not be presented as real inventory. It creates no sellers, prices, or stock.
8. To import a real catalog, copy `backend\catalog-import.template.json` to `backend\catalog-import.local.json`, replace every placeholder with verified catalog data, then run:

   ```powershell
   npm --prefix backend run db:import:catalog -- .\catalog-import.local.json
   ```

   The importer is disabled in production, requires referenced categories/products and an existing approved seller for each offer, and only inserts missing records. Existing records are never updated or deleted. Prices and stock are required input values and are never guessed. The template is intentionally incomplete and is not real product/seller data.
9. Start the API and frontend:

   ```powershell
   npm run dev
   ```

   API: `http://localhost:4000`; health check: `http://localhost:4000/health`; web: `http://localhost:5173`.

To run each app separately use `npm run dev:api` or `npm run dev:web`. Stop with `Ctrl+C`.

## Customer and seller quick path

1. Visit `/register` and create a customer account, or seed/use the local sample seller.
2. Browse/search the product catalog, open an offer and add it to the cart. For catalog data, seed the local demo seller as above.
3. Open `/projects/new`, enter room dimensions, then review and edit the approximate shopping list and offers.
4. Checkout with **COD**, or **Mock payment (development only)**. Mock records are marked `SIMULATED`; no payment is charged or verified.
5. Visit `/orders` to view the parent order and seller-specific fulfillment groups.
6. For seller actions, log in to the approved demo seller and open `/seller/dashboard`. A new seller application is pending until manually approved; no admin approval UI is shipped.

## Tests and build

```powershell
npm --prefix backend test
npm run build
```

The unit tests do not imply a successful live database connection or SQL data migration. Transactions require a replica set, not a standalone MongoDB server.

## API and Postman

Base URL: `http://localhost:4000/api/v1`. Import `postman/FULMORA_API_COLLECTION.json`; set `baseUrl`, run Register or Login, and use the returned access token for customer/seller requests. Refresh-token rotation uses the browser/Postman cookie jar.

## GitHub Pages and hosted backend

The repository includes GitHub Actions for tests and frontend deployment. Push to `master` or `main` to deploy the Vite frontend to GitHub Pages.

Before deployment:

1. Enable **Settings > Pages > Build and deployment > GitHub Actions** in the repository.
2. Add a repository secret named `VITE_API_BASE_URL` containing the public hosted API URL plus `/api/v1`, for example `https://api.example.com/api/v1`.
3. Deploy the backend with `backend/Dockerfile` or `render.yaml` to an HTTPS host with MongoDB Atlas.
4. Set the backend `NODE_ENV=production`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `FRONTEND_ORIGIN`, `COOKIE_SECURE=true`, and `COOKIE_SAMESITE=none` environment variables.
5. Add the exact GitHub Pages origin to `FRONTEND_ORIGIN`, for example `https://adarsh-tech1.github.io`.

GitHub Pages only hosts the frontend. The backend, MongoDB, secrets, backups, and monitoring must be operated separately. The MVP is not production-ready; see [deployment and recovery](docs/DEPLOYMENT.md).

## Documentation

Start at [`docs/README.md`](docs/README.md). Includes architecture, database reference and ER diagram, API, security, workflows, deployment, decisions and project status.
