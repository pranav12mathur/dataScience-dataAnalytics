# Architecture and delivery roadmap

## Scope

This is a simulated banking application for synthetic customers. It must never connect to payment rails or imply that deposits, withdrawals, loans, or cards are real financial services. Production readiness here means secure, tested software operation; it does not make this software suitable for handling real customer funds.

## System boundaries

- **Web client:** React + Vite + TypeScript. It owns presentation and client-side validation only; the API is authoritative for identity, permissions, balances, and transaction state.
- **API:** FastAPI modular monolith, with routers -> services -> SQLAlchemy repositories/models. Pydantic schemas form the request/response boundary. Authenticated customer identity comes only from validated access tokens.
- **Persistence:** MySQL 8/InnoDB, Alembic schema migrations. Use `DECIMAL(19,4)` and ISO currency codes. Store timestamps in UTC.
- **Hosting:** Vercel for static frontend and a Python serverless API adapter; managed MySQL elsewhere. Serverless connection counts and provider transaction/locking guarantees must be validated before production. A persistent API host may be required if transaction duration or connection constraints make serverless unsuitable.

## Domain and integrity rules

Tables: users, accounts, transactions (immutable transfer/operation records), beneficiaries, refresh_tokens, notifications, loan_applications, cards, audit_logs, and idempotency_keys. Foreign keys are restrictive for financial history; sensitive entities use status/soft deactivation instead of destructive deletes. Add indexes for account ownership, transaction account/date, token hashes, and idempotency scope.

Transfers run in one database transaction. Validate amount/currency, ownership, active status, and recipient before mutation. Lock both accounts in stable primary-key order (`SELECT ... FOR UPDATE` on MySQL), re-read balances, debit and credit, append the immutable ledger record(s), save the idempotency result, and commit together. Unique idempotency scope prevents replay. No caller-provided account ID grants access. Balance is a materialized value that must reconcile to ledger entries; tests must exercise rollback, duplicates, insufficient funds, and concurrent debits. Cash-like deposit/withdraw operations are explicitly simulated and audited.

## Identity and security

Use Argon2id or bcrypt password hashes; short-lived signed access tokens; opaque random refresh tokens stored as hashes, rotated atomically, and revoked on logout/reuse. Refresh cookies are Secure, HttpOnly, and SameSite-configured for the deployed domain topology; CSRF protections are required when cross-site cookies are used. Password recovery tokens are one-use, hashed, and time limited; delivery requires a configured mail provider and must not leak account existence. Admin routes enforce role checks in the API and write audit records. Configure explicit CORS origins, auth rate limits, request validation, security headers, and secret-free logs. Never ship secrets in Vite variables.

## API surface (versioned under `/api/v1`)

- `POST /auth/login`, `/auth/guest`, `/auth/refresh`, `/auth/logout`; `GET/PATCH /users/me`, `POST /users/me/password`. Public self-registration is disabled; create users through a trusted backend shell command. Guest access uses one shared synthetic customer profile.
- `GET/POST /accounts`, `GET /accounts/{id}` (owner/admin check)
- `POST /transfers`, `/accounts/{id}/deposits`, `/accounts/{id}/withdrawals`; `GET /transactions` with filters and cursor/page pagination; receipt and CSV export endpoints
- `GET/POST/DELETE /beneficiaries`; `GET/POST /loans`; `GET/POST /cards`; `GET /notifications`, `PATCH /notifications/{id}`
- Admin-only customer, account status, loan review, transaction, analytics, and audit endpoints under `/admin`
- `GET /health/live` (no dependency disclosure) and `/health/ready` (dependency check)

## Frontend routes

Public: landing, login, registration, not-found. Authenticated customer shell: dashboard, accounts, transfer, deposit, withdrawal, beneficiaries, transactions, statements, loan simulation, card simulation, notifications, profile. Admin shell: overview, customer management, transaction monitoring, loan review. Route guards improve navigation only; backend authorization remains mandatory. Use shared form, dialog, loading/error/empty, responsive table, and navigation components. Respect reduced motion; avoid animation in transaction confirmation flows.

## Staged roadmap and exit gates

1. **Architecture (current):** document boundaries, data invariants, API, routes, security risks, hosting assumptions. Exit when the design is reviewable before implementation.
2. **Backend foundation:** settings, database/session lifecycle, models, Alembic baseline, health endpoints, structured errors. Exit with migration and database-backed smoke checks.
3. **Identity:** registration/login/refresh rotation/revocation, profile/password, recovery integration, rate limits, roles. Exit with auth and authorization tests.
4. **Accounts and ledger:** account lifecycle, atomic transfer/deposit/withdraw, idempotency, history/export, reconciliation checks. Exit with rollback and concurrent-operation tests.
5. **Other domains/admin:** beneficiaries, notifications, simulated loans/cards, admin actions and audit log. Exit with owner/admin authorization coverage.
6. **Frontend:** responsive design system and all routes; integrate each workflow against live API responses. Exit with form, error, accessibility, and responsive checks.
7. **Hardening:** backend unit/integration/concurrency tests, frontend tests, Playwright critical journeys, dependency/security review, docs. Fix critical/high findings before any deployment.
8. **GitHub and deployment:** initialize repo only if none exists; configure CI, deploy frontend/API, provision managed MySQL, apply migrations, set secrets via provider controls. Exit only with verified live smoke tests and actual URLs.

## Blocking production inputs

Cloud deployment requires an authorized GitHub repository, Vercel project/account access, managed MySQL credentials/SSL details, production domains, and a mail provider for password recovery. These are not present in source code and must not be fabricated. Until provided/configured, local implementation and verification can proceed with a disposable local test database; no production claim is valid.
