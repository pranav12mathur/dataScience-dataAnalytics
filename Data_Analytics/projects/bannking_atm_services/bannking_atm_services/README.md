# Northstar Bank — simulated banking system

Northstar is a portfolio project for synthetic users. It simulates accounts, ledger transactions, beneficiaries, notifications, loan applications, and virtual card records. It does **not** connect to payment networks, move real money, issue actual cards, or provide real credit.

## Architecture

- `frontend/`: React 19, Vite, TypeScript, Tailwind CSS 4, React Router, Axios, React Hook Form, Zod, AOS, and Recharts.
- `backend/`: FastAPI, SQLAlchemy 2, Pydantic, PyJWT, Argon2id, SlowAPI, MySQL/PyMySQL.
- `backend/alembic/`: schema migrations.
- `docs/architecture.md`: boundaries, integrity rules, API outline, risks, and staged delivery gates.
- `vercel.toml`: Vercel web/API services and same-origin `/api` routing.

## Local setup

Requirements: Python 3.12+, Node.js 20+, and MySQL 8.0+ (or SQLite for local smoke work only).

1. Copy `.env.example` to `.env`, set a unique local database URL and a long random JWT secret. Configure `CORS_ORIGINS` for the browser origin.
2. Create a Python environment and install backend dependencies:

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload
   ```

3. In another terminal install and run the frontend:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

Vite proxies `/api` to `http://127.0.0.1:8000`. To use another API origin, set `VITE_API_BASE_URL`. API documentation is at `/docs` while the backend is running.

## Verification

```powershell
cd backend
.\.venv\Scripts\python -m pytest -q
```

```powershell
cd frontend
npm test
npm run build
npm audit
```

Ledger tests use SQLite and verify decimal arithmetic, idempotency, insufficient funds, ownership, and currency rejection. They do not prove InnoDB row locking or MySQL behavior; run the integration and concurrent transfer tests against a disposable MySQL 8 instance before production use.

## User provisioning

Public self-registration is disabled. Visitors can use the shared synthetic guest profile for demos; its data is visible to every guest. Create separate customer or administrator users through a trusted shell after configuring the backend environment and applying Alembic migrations:

```powershell
cd backend
.\.venv\Scripts\python -m scripts.create_user
```

The script prompts for email, name, role, and a password without echoing the password. Never use a known default password or expose this command through the public API.

## Environment variables

Backend: `DATABASE_URL`, `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `FRONTEND_URL`, `CORS_ORIGINS`, `ENVIRONMENT`.

Frontend: `VITE_API_BASE_URL`. Vite variables are public and must contain no secrets.

## Deployment

The root `vercel.toml` configures the frontend and FastAPI as Vercel Services, routing `/api/*` to the backend. Add the backend variables to the API service and only `VITE_API_BASE_URL=/api/v1` to the web service. Provision managed MySQL separately, use TLS, run `alembic upgrade head`, then test live auth, transactions, concurrency, cookies, and administrator access. No cloud project, database, domain, or credentials are committed here; deployment URLs must be reported only after live verification.

## Current implementation limits

- Password reset email delivery needs an SMTP/provider integration; the password-change flow is available, but reset requests are not implemented.
- The API currently has only service-level ledger tests; HTTP authorization, cookie, and MySQL concurrency tests remain required.
- Database-backed verification run here used SQLite. No managed MySQL or production deployment has been configured.
- Vercel service deployment has not been run from this workspace.
