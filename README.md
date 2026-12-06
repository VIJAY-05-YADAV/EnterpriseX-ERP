# EnterpriseX — Integrated ERP Platform

EnterpriseX is a modular educational ERP implementation covering procurement, vendors, goods receipt, inventory, sales, invoices, payments, approvals, finance, analytics and audit history. It follows Project 08's required stack: Next.js/TypeScript, Express REST API, PostgreSQL, Python/FastAPI, Redis, Docker Compose and GitHub Actions. Use synthetic data only. This is an assessment implementation, not a certified financial system.

## Architecture

- **Web** (`apps/web`): responsive Next.js command-center dashboard.
- **Core API** (`apps/api`): authentication, role-based authorization, transactional business operations and audit records.
- **System of record** (`db/schema.sql`): PostgreSQL constraints and indexes.
- **Analytics** (`services/analytics`): independent FastAPI service for balanced journal validation, tax calculations and consolidated reporting.
- **Redis**: provisioned for cache/job infrastructure; queue consumers are not enabled in this baseline.

## Requirements
Docker Desktop with Compose v2, Git. For non-Docker development: Node.js 20+, Python 3.12+, PostgreSQL 16+, Redis 7+.

## Run with Docker (recommended)

1. Copy `.env.example` to `.env`; change `POSTGRES_PASSWORD` and `JWT_SECRET` for any shared environment.
2. From this directory run:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
docker compose ps
docker compose logs -f api
```

3. Open `http://localhost:3000` (web), `http://localhost:4000/health` (API), `http://localhost:8000/docs` (analytics OpenAPI).
4. Create a first user (public registration deliberately grants only the low-privilege `sales` role):

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/auth/register -ContentType 'application/json' -Body '{"name":"Demo User","email":"demo@example.com","password":"DemoPassword123!"}'
```

For role-based local demonstration, run `docker compose exec api npm run seed` after containers are healthy. Demo credentials: `admin@enterprisex.local / Admin@12345`, `procurement@enterprisex.local / Procure@12345`, `warehouse@enterprisex.local / Warehouse@12345`, `sales@enterprisex.local / Sales@12345`, `finance@enterprisex.local / Finance@12345`, `manager@enterprisex.local / Manager@12345`. These are local-only demo credentials: change/remove them before any shared deployment. Public registration remains limited to sales role.

## API examples

Login: `POST /api/auth/login` JSON `{ "email":"demo@example.com", "password":"DemoPassword123!" }`. Use returned bearer token for `/api/dashboard`, `/api/vendors`, `/api/products`, `/api/purchase-orders`, `/api/invoices`. API responses use safe error messages and `X-Request-Id`.

| Method | Endpoint | Permission | Purpose |
|---|---|---|---|
| GET | `/health` | public | Readiness + database check |
| POST | `/api/auth/register` | public | Register low-privilege sales user |
| POST | `/api/auth/login` | public | JWT login |
| GET | `/api/dashboard` | authenticated | ERP KPI summary |
| GET/POST | `/api/vendors` | auth / procurement | Vendor management |
| GET/POST | `/api/products` | auth / warehouse, procurement | Inventory catalogue |
| GET/POST | `/api/purchase-orders` | auth / procurement | Purchase request + approval creation |
| POST | `/api/purchase-orders/:id/approve` | manager | Approve pending PO |
| POST | `/api/receipts` | warehouse | Atomic goods receipt + stock ledger |
| POST | `/api/sales-orders` | sales | Atomic stock decrement, invoice and journal record |
| GET | `/api/invoices` | authenticated | Invoice listing |
| POST | `/api/invoices/:id/payments` | finance | Payment posting |
| GET | `/api/audit-logs` | manager | Audit history |
| GET | `/api/reports/summary` | finance, manager | Reporting summary |

Analytics: `POST /finance/validate-journal`, `POST /finance/tax`, `GET /reports/summary`. Interactive OpenAPI at `/docs`.

## Local development

```bash
npm install
npm run dev:api
# another terminal
npm run dev:web
````
Set `DATABASE_URL`, `JWT_SECRET`, `WEB_ORIGIN`, `NEXT_PUBLIC_API_URL`. Apply `db/schema.sql` to PostgreSQL before starting the API. For analytics: `cd services/analytics && python -m venv .venv && pip install -r requirements.txt && uvicorn main:app --reload --port 8000`.

## Tests

```bash
npm install
npm --workspace apps/api test
cd services/analytics
pip install -r requirements.txt
pytest -q
```

The API tests include health, unauthenticated access and invalid registration checks. Analytics tests cover balanced/unbalanced journal validation and tax calculations. Run integration tests with a disposable database before production use.

## Assessment mapping (15/15 scope)

1. ERP frontend architecture — shared navigation and responsive module dashboard.
2. ERP backend architecture — domain endpoints and role gates.
3. ERP database design — normalized entities, foreign keys, checks and indexes.
4. ERP authorization — JWT and server-side RBAC.
5. Python finance processing — journal balance and tax calculations.
6. FastAPI business reporting — consolidated SQL metrics.
7. Cross-module workflow — PO approval; sales transaction posts stock, invoice and journal atomically; receipt updates stock ledger atomically.
8. Integrations — REST contracts and analytics service boundary; external email/document/vendor providers remain adapter-ready, not live integrations.
9. Docker infrastructure — Compose services, health checks, persistent DB/Redis and private bridge network.
10. Git governance — CODEOWNERS and contribution guidance.
11. CI/CD — GitHub Actions checks.
12. End-to-end testing — API and analytics tests; browser Playwright suite is a recommended extension.
13. API documentation — endpoint matrix and FastAPI OpenAPI; Postman collection included.
14. Deployment — container build and environment configuration; public cloud/DNS/HTTPS/backup restore evidence must be completed by deployer.
15. Incident simulation — documented reconciliation SQL and recovery runbook.

## Important implementation boundaries

This is a runnable assessment baseline, not a claim that every enterprise-grade production integration is live. Redis is provisioned but no BullMQ worker is wired yet; email, object storage and external vendor API are adapter-ready only; cloud deployment, HTTPS domain, monitoring, verified backups, Playwright browser coverage and production secrets management require environment-specific setup. The database journal schema enforces equal debit/credit per row as a simplified teaching model; use journal header + lines and full double-entry posting controls before real finance use.

## Security notes

Never commit `.env`; use a long random JWT secret and strong database password. Public registration cannot choose privileged roles. Do not use demo credentials in production. Restrict network access, enable HTTPS, configure backups and review permissions before deployment.
