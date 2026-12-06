# Incident simulation runbook

1. Capture request ID, timestamp, endpoint and sanitized error.
2. Inspect `audit_logs`, `stock_ledger`, `invoices`, `journal_entries` and relevant entity status.
3. Reproduce in a disposable environment using synthetic data.
4. Check invariants: product quantity equals opening quantity plus stock ledger movements; sales invoice total matches sales order; each posted journal is balanced.
5. For cross-module write failures, verify transaction rollback before retry. Do not blindly replay non-idempotent operations.
6. Add a regression test for the exact failing path and verify duplicate references are rejected by unique constraints.
7. Document root cause, corrective migration and reconciliation result.

Example stock reconciliation query:

```sql
SELECT p.id,p.sku,p.quantity,COALESCE(SUM(sl.quantity),0) ledger_quantity
FROM products p LEFT JOIN stock_ledger sl ON sl.product_id=p.id
GROUP BY p.id,p.sku,p.quantity;
```

The current baseline does not maintain a separately stored opening balance; seed/adjustment events must be represented in the ledger before treating this comparison as an invariant.
