# MongoDB entity relationship diagram

Implemented Mongoose model references and cardinalities. These are document references, not SQL foreign keys:

```mermaid
erDiagram
  USERS ||--o{ REFRESH_TOKENS : rotates
  USERS ||--o{ USER_ADDRESSES : owns
  USERS ||--o| SELLERS : operates
  CATEGORIES ||--o{ PRODUCTS : classifies
  PRODUCTS ||--o{ SELLER_LISTINGS : offered_as
  SELLERS ||--o{ SELLER_LISTINGS : owns
  SELLER_LISTINGS ||--o{ INVENTORY_MOVEMENTS : records
  USERS ||--o{ CUSTOMER_PROJECTS : plans
  CUSTOMER_PROJECTS ||--o{ PROJECT_ITEMS : contains
  PRODUCTS o|--o{ PROJECT_ITEMS : suggested_match
  SELLER_LISTINGS o|--o{ PROJECT_ITEMS : selected_offer
  USERS ||--o| CARTS : owns
  CARTS ||--o{ CART_ITEMS : contains
  SELLER_LISTINGS ||--o{ CART_ITEMS : selected_offer
  USERS ||--o{ ORDERS : places
  ORDERS ||--|{ SELLER_ORDERS : split_into
  SELLERS ||--o{ SELLER_ORDERS : fulfils
  SELLER_ORDERS ||--|{ ORDER_ITEMS : contains
  SELLER_LISTINGS o|--o{ ORDER_ITEMS : historical_source
  ORDERS ||--o| PAYMENTS : records
```

The parent `orders` document lets a customer view a single order. `seller_orders` scopes seller status and commission snapshots independently. `order_items` stores item name, SKU and price at purchase time so catalog/offer edits cannot rewrite order history.

The SQL snapshot and migrations under `database/` are retained as a legacy reference and are not executed by the MongoDB application. A `Review` model exists, but review endpoints are not implemented. Shipment events, returns, audit logs, payout ledgers and admin permission collections/endpoints are not implied to exist.
