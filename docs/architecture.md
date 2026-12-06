# Architecture & Data Flow

```mermaid
flowchart LR
 Browser[Next.js UI] -->|JWT REST| API[Express Core API]
 API --> DB[(PostgreSQL System of Record)]
 API --> R[(Redis cache / jobs provisioned)]
 API --> FA[FastAPI Analytics]
 FA --> DB
```

## Ownership
PostgreSQL is authoritative for users, vendors, products, purchasing, orders, invoices, payments, stock ledger, journal entries, approvals and audit events. Express owns transactional business commands and authorization. FastAPI owns deterministic calculations and read-oriented analytics; it does not duplicate business entities.

## Transaction boundaries
- Purchase order creation and approval request insertion are one database transaction.
- Goods receipt updates product quantity and inserts stock ledger entry in one transaction.
- Sales order locks product row (`FOR UPDATE`), validates availability, decrements stock, inserts stock movement, invoice, journal and audit event in one transaction. Any error rolls back all changes.
- Payment locks invoice row, rejects closed/incorrect amount, inserts payment and marks invoice paid in one transaction.

## Authorization
JWT claims include user id and role. All business routes require authentication. Role allow-lists are checked in Express middleware; admin bypasses role-specific checks. Public registration only creates sales-role users.
