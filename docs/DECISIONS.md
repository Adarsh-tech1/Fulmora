# Architecture and product decisions

| Decision | Rationale / consequence |
|---|---|
| MongoDB with Mongoose | The user later explicitly requested migration from MySQL to MongoDB. Existing application behavior is retained over document references; legacy SQL files remain archived and are not executed. |
| Modular monolith and JavaScript ES modules | Fits the current MVP and preserves clear route/controller/service/repository boundaries without premature service deployment. |
| ObjectId references for persisted entities | Models keep domain documents independently addressable while explicit ObjectId references preserve seller, product, order and user ownership relationships. |
| One customer account can also own one seller profile | Seller onboarding attaches a seller record to the authenticated user; seller status is independent of the customer login identity. |
| Seller approval is intentionally manual/out-of-band | Public registration never grants approved status. This MVP has no admin screen or seller KYC pipeline and says so instead of pretending one exists. |
| Rule-based project estimates | Transparent formulas can run without an AI service; all quantities are approximate, editable, and not professional material takeoffs. |
| Parent and seller-specific orders | Customer gets one order/history record while seller actions/status are isolated per suborder. Historical item names, SKU and price remain snapshotted. |
| Checkout and inventory operations use MongoDB transactions | Stock is conditionally decremented and related order, payment and inventory records commit together. Local transaction workflows require a replica set. |
| COD and no-charge `MOCK` only | No gateway credentials/verification exist. Mock is recorded as `SIMULATED`, never `PAID`; no false payment success. |
| Omit refunds, payouts, shipping, tax and financial claims | They need provider/legal/settlement-specific controls. UI and docs explicitly state these are not integrated. |
| Hashed rotating refresh cookies; memory access token | Persistent browser storage is avoided for access tokens. Refresh cookie is HttpOnly; HTTPS deployments require secure flag. |
| No default user/admin credentials | Optional sample seed requires a caller-selected local password and hashes it. No administrative account is created. |
| MongoDB model initialization is the active bootstrap | `npm run db:init` connects to MongoDB and initializes model indexes; it does not execute or migrate the preserved SQL files. |
