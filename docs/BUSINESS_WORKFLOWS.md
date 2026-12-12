# Business workflows

## Customer registration and browse

1. Customer creates an account; backend validates input, bcrypt-hashes the password and returns an access token while storing only a digest of a random refresh token in MongoDB.
2. React calls public category/product APIs. Catalog entries are database-backed, and offer prices/stock are attributed to individual approved sellers.
3. A customer selects a seller offer, then `/cart/items` rechecks seller approval, active offer and available stock. Cart totals are derived from stored offer prices.

## Project-based shopping

1. Customer creates a project with name/type and room dimensions.
2. Rule engine estimates a small starter list: two coats of paint at 10 m²/L, primer at 10 m²/L, roller kit at 35 m² per kit, flooring area plus 10%, and one light per 12 m². Results use ceiling/minimum quantities and are clearly marked estimates.
3. Requirements are editable, optional catalog matches and approved seller offers are shown, and offer selection is saved. Formulas do not claim engineering-grade takeoffs; customer must verify requirements.

## Combined multi-seller order

1. Customer chooses address and COD or the explicitly labeled development-only mock option.
2. Checkout opens one MongoDB session transaction, rechecks stock/approval, calculates totals and commission snapshots on the server, and uses conditional stock updates.
3. Creates one parent order, one seller-specific suborder per seller, historical order item snapshots, one payment-status record, and inventory movements/deductions; removes cart lines and commits.
4. COD remains payment pending. The mock option is `SIMULATED`, no money is moved or verified. The UI displays the customer order with separate seller groups.
5. Parent cancellation is allowed only before seller processing/shipping; stock restoration and cancellation movement commit with status updates. Seller status changes are authenticated and owner-scoped. Shipment tracking is not fabricated.

## Seller onboarding and management

1. Signed-in customer submits business name/type/contact/address; one seller profile is attached to the existing user and starts `PENDING`.
2. Trusted manual review is required. No operational admin approval UI or seller document upload is present.
3. An approved seller can list an existing catalog product, change its own price/active flag/stock and append inventory movements.
4. Seller order queries/status changes filter by owner; cross-seller IDs cannot mutate another seller's order.

## Explicitly deferred

Real gateway payment, verified webhooks, taxes, shipping-provider quotes/tracking, disputes, cancellation/return/refund policies, payout reconciliation, seller ledger, product moderation, reviews, notifications and operating admin analytics require separate production-grade workflows.
