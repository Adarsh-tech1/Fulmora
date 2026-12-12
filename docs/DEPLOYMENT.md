# Deployment and recovery

## Local environment

Follow root `README.md` for Node.js 20+, MongoDB, environment setup, model index initialization and dev startup. The API listens on port 4000, Vite on port 5173. Configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `FRONTEND_ORIGIN`, `COOKIE_SECURE`, and `VITE_API_BASE_URL` for the environment. Keep real secret values out of the repo and browser bundle.

## Production is not approved

This MVP is not production-ready. Before deployment, complete and independently review: gateway payment/signature/webhook integration; settlement and refund/commission ledger; admin and seller approval/moderation; legal seller KYC and protected file storage; shipping and customer address management; CSRF/session policy; MongoDB transaction/concurrency integration tests; monitoring, audits, privacy/retention, accessibility, dependency and penetration checks.

If staging is used for review, deploy frontend/backend separately, set an exact HTTPS frontend origin and `COOKIE_SECURE=true`, and use private TLS MongoDB connectivity. Add HTTPS, a managed secret store, least-privilege database user, platform health probes against `/health`, structured redacted logs, process supervision, backups and automated checks. Never expose DB creds to Vite variables (all `VITE_` values are public).

## Schema and data protection

Run `npm run db:init` once per environment before serving traffic to initialize Mongoose indexes. This does not migrate data from the preserved SQL files. MongoDB multi-document transactions require a replica set; configure a tested single-node replica set locally or use an Atlas deployment that supports transactions.

The legacy SQL files are not part of active startup or initialization. Do not run `db:seed:demo` in a production environment.

## Recovery

1. Pause writes or route traffic to a maintenance response.
2. Preserve logs and a verified pre-change MongoDB backup.
3. Restore a backup to a separate database first and validate document references/application reads.
4. If a data/index change is the fault, restore the compatible snapshot or write a reviewed corrective migration; never improvise destructive collection drops.
5. Restore service configuration/secrets from the authorized secret manager, validate `/health`, then reopen traffic.
6. Record incident, data-loss window and recovery evidence. Test restores periodically.

No hosted deployment, backup, live monitoring or restore test was executed for this local MVP.
