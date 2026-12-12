# FULMORA documentation

FULMORA is a React/Express modular-monolith MVP using **MongoDB with Mongoose** as its active application database. The SQL files under `database/` are retained as legacy references and are not executed.

| Document | Purpose |
|---|---|
| [System architecture](SYSTEM_ARCHITECTURE.md) | Component boundaries, API and authorization |
| [Database reference](DATABASE_REFERENCE.md) | Active MongoDB models and legacy SQL reference |
| [ER diagram](ER_DIAGRAM.md) | Relationships and cardinality |
| [API documentation](API_DOCUMENTATION.md) | Implemented routes, inputs, responses and limits |
| [Business workflows](BUSINESS_WORKFLOWS.md) | Customer project, checkout, order and seller flows |
| [Security](SECURITY.md) | Authentication, inventory, data and payment boundaries |
| [Deployment](DEPLOYMENT.md) | Local setup and production readiness checklist |
| [Decisions](DECISIONS.md) | Key architecture/product choices |
| [Project status](PROJECT_STATUS.md) | Delivered scope, actual checks and remaining work |

`npm run db:init` initializes Mongoose model indexes. No SQL-to-MongoDB data migration has been performed.
