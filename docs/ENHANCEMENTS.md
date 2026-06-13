# CRM Suite — Advanced Features

This document covers the modules added in the enhancement pass: data export & backup,
activity logs (audit trail), dashboard KPIs, returns / refunds, and the task &
follow-up system. It complements `docs/ARCHITECTURE.md`.

---

## 1. Module map

| Layer        | Location                                              | Purpose                                         |
| ------------ | ----------------------------------------------------- | ----------------------------------------------- |
| Audit Trail  | `com.crm.audit` + wiring in Sale/Product/Customer/... | Record critical user actions                    |
| Tasks        | `com.crm.task`                                        | CRM follow-up / reminder work queue             |
| Returns      | `com.crm.returns`                                     | Product returns — adjusts stock, finance, sale  |
| Dashboard    | `com.crm.report.ReportController` (extended)          | Today's sales, profit, pending payments         |
| Export       | `com.crm.backup.ExportController`                     | CSV / Excel XML / PDF exports per module        |
| Backup       | `com.crm.backup.BackupController`                     | Full JSON snapshot + safe restore               |

Frontend pages added/updated:

| Page                       | Route        | Audience |
| -------------------------- | ------------ | -------- |
| `pages/Tasks.jsx`          | `/tasks`     | All      |
| `pages/Returns.jsx`        | `/returns`   | All      |
| `pages/ActivityLogs.jsx`   | `/activity`  | Admin    |
| `pages/Backup.jsx`         | `/backup`    | Admin    |
| `pages/Dashboard.jsx`      | `/dashboard` | All      |

---

## 2. Database schema additions

All tables use Hibernate `ddl-auto: update` against the existing H2 file DB — no
manual migration is required.

### `audit_log`
| Column       | Type        | Notes                                        |
| ------------ | ----------- | -------------------------------------------- |
| id           | bigint PK   |                                              |
| user_id      | bigint      | FK-by-id to `app_user` (nullable for system) |
| username     | varchar     | Denormalised for easy listing                |
| action_type  | varchar(32) | `CREATE / UPDATE / DELETE / STOCK_ADJUST / RETURN / LOGIN / LOGOUT` |
| entity_name  | varchar(64) | e.g. `Customer`, `Sale`, `Task`              |
| entity_id    | bigint      | Optional – null for aggregate actions        |
| message      | varchar(500)| Human-readable change summary                |
| created_at   | timestamp   | Indexed for range queries                    |

Indexes: `(entity_name, entity_id)`, `(username)`, `(created_at)`.

### `task_item`
| Column        | Type         | Notes                                        |
| ------------- | ------------ | -------------------------------------------- |
| id            | bigint PK    |                                              |
| customer_id   | bigint       | Optional – tasks can be unassigned           |
| title         | varchar(200) | Required                                     |
| type          | varchar(32)  | `CALL / PAYMENT_FOLLOWUP / MEETING / EMAIL / OTHER` |
| status        | varchar(16)  | `PENDING / COMPLETED`                        |
| due_date      | date         | Used for overdue / today indicators          |
| notes         | varchar(1000)| Free text                                    |
| assigned_to   | varchar      | Optional team member name                    |
| created_at    | timestamp    |                                              |
| completed_at  | timestamp    | Set when moved to `COMPLETED`                |

### `sale_return`
| Column         | Type        | Notes                                          |
| -------------- | ----------- | ---------------------------------------------- |
| id             | bigint PK   |                                                |
| sale_id        | bigint      | Original sale                                  |
| product_id     | bigint      | Product being returned                         |
| quantity       | int         | Must be > 0 and ≤ remaining on the sale line   |
| refund_amount  | decimal     | Defaults to `line.unit_price × qty`            |
| cost_impact    | decimal     | `line.cost_price × qty`, used to reverse profit|
| reason         | varchar(500)| Optional                                       |
| return_date    | date        |                                                |

### Enum change
`stock_movement.type` gains a new value: `RETURN` (`RETURN_REVERSAL` is recorded as
`ADJUSTMENT` with `ref_type = RETURN_REVERSAL`).

---

## 3. Business rules

### Returns
1. The sale referenced by `sale_id` must not be `CANCELLED`.
2. `quantity` ≤ (original line qty − sum of prior returns for the same product).
3. If `refund_amount` is omitted, default to `unit_price × qty`. It may be reduced
   (partial refund) but never exceed the original line total.
4. Stock for the product is **increased** by `quantity`; a `StockMovement(RETURN)`
   row is written with the new balance.
5. If the sale was `PAID`, a `LedgerEntry(EXPENSE, "Refund")` is recorded with
   `ref_type=RETURN`, `ref_id=saleReturn.id`.
6. If the sale was `CREDIT`, the customer's `credit_balance` is reduced by the
   refund (clamped at zero).
7. The source sale's `total` and `profit` are adjusted: profit changes by
   `refund − cost_impact` (the margin that was earned on the returned units is
   backed out).
8. An audit entry (`action=RETURN`) is written.
9. Deleting a return reverses each of the steps above in a single transaction.

### Tasks
1. If `customer_id` is provided, the customer must exist.
2. Toggling status writes `completed_at` on → `COMPLETED`, clears it otherwise.
3. Overdue = `status = PENDING AND due_date ≤ today`.

### Audit
Invoked from **Sale**, **Customer**, **Product**, **LedgerEntry**, **Task**,
**SaleReturn**, **Backup**, **Restore** controllers. Captures the authenticated
username from the Spring `SecurityContext`, falling back to `system` when called
outside of a user session.

### Dashboard
Added fields in `/api/reports/dashboard`:
- `todaysSales` — sum of non-cancelled sale totals where `sale_date = today`
  (aggregated in SQL via `coalesce(sum(...), 0)` — no in-memory scan).
- `todaysProfit` — same aggregation on `profit`.
- `todaysSalesCount` — count of today's non-cancelled sales.
- `pendingPayments` — `sum(customer.credit_balance)`.

### Backup
- **Export (`GET /api/backup`)** returns a single JSON file with customers,
  customer_payments, products, sales (with items), ledger, stock_movements,
  tasks and returns.
- **Restore (`POST /api/backup/restore?replace=false|true`)** loads the file.
  - *Validation*: version prefix `1.`, non-blank names & SKUs, no duplicate SKUs.
  - *Transactional*: runs inside a single `@Transactional` so a failure mid-way
    rolls back all inserts.
  - *ID preservation*: uses H2 `MERGE ... KEY(id)` via `JdbcTemplate`, so
    references between tables (`sale.customer_id`, `sale_item.sale_id`, etc.)
    survive the round trip.
  - *Replace mode* first deletes all business tables in dependency order.
- Requires `ROLE_ADMIN`.

---

## 4. API surface added

### Audit
```
GET  /api/audit-logs
     ?user=&action=&entity=&from=YYYY-MM-DD&to=YYYY-MM-DD&page=0&size=50
     → { items: [AuditLog...], total, page, size }
```

### Tasks
```
GET    /api/tasks?status=&customerId=&type=
GET    /api/tasks/overdue
GET    /api/tasks/{id}
POST   /api/tasks
PUT    /api/tasks/{id}
PATCH  /api/tasks/{id}/status      body: { "status": "COMPLETED" } (omit to toggle)
DELETE /api/tasks/{id}
```

### Returns
```
GET    /api/returns
GET    /api/returns/sale/{saleId}
POST   /api/returns       body: { saleId, productId, quantity, refundAmount?, reason? }
DELETE /api/returns/{id}
```

### Dashboard (extended)
```
GET /api/reports/dashboard
  → existing fields + { todaysSales, todaysProfit, todaysSalesCount, pendingPayments }
```

### Export
```
GET /api/export/customers.csv  |  .xlsx  |  .pdf
GET /api/export/products.csv   |  .xlsx  |  .pdf
GET /api/export/sales.csv      |  .xlsx  |  .pdf
GET /api/export/finance.csv    |  .xlsx  |  .pdf
```
> `.xlsx` uses SpreadsheetML 2003 (a single-file XML format that Excel and
> LibreOffice open natively). It avoids pulling in Apache POI. Actual file
> extension on disk is `.xls` — open it directly, don't rename.

### Backup
```
GET  /api/backup            → streams a JSON backup file
GET  /api/backup/preview    → { customers, products, sales, ledger, tasks, returns, version }
POST /api/backup/restore?replace=false|true      (ADMIN)
```

---

## 5. Frontend component tree

```
App.jsx
├── /dashboard  → Dashboard.jsx   (added 3 KPI cards: today's sales/profit/pending payments)
├── /tasks      → Tasks.jsx       (filters, editor, status toggle, overdue badge)
├── /returns    → Returns.jsx     (list + modal editor with auto-refund calc)
├── /activity   → ActivityLogs.jsx (paginated table with 5 filters)   [admin]
└── /backup     → Backup.jsx      (download, restore, per-module CSV/XLS/PDF) [admin]
```

New navigation entries live in `components/Shell.jsx`:
- `Tasks` under the main section
- `Returns` under Analyse
- `Activity` and `Backup` under Admin (visible only when `user.role === 'ADMIN'`)

The API client (`src/api/client.js`) exposes new endpoints under the
`endpoints` object — search for `tasks`, `returns`, `auditLogs`, `backup*`,
`export*`.

---

## 6. Setup & run

### Prerequisites
- JDK 24 (or any JDK ≥ 21 that can build Spring Boot 3.5).
- Maven 3.9+.
- Node 18+ and npm.

### Backend
```bash
cd backend
mvn spring-boot:run
```
- API on `http://localhost:8080/api`
- H2 console on `http://localhost:8080/h2`
  (JDBC URL `jdbc:h2:file:./data/crmdb;AUTO_SERVER=TRUE`)

### Frontend
```bash
cd frontend
npm install
npm run dev
```
- UI on `http://localhost:5173`
- Vite proxies `/api` → `http://localhost:8080`.

### First login
The existing auth flow (`/api/auth/register`, `/api/auth/login`) is unchanged. The
first registered user gets role `ADMIN`, which is required for
`/activity`, `/backup`, and the restore endpoint.

### Testing the new flows
1. **Tasks** — `/tasks` → "New task" → pick customer → due date today → save.
   Re-open list: item shows a "Due today" badge. Tick the checkbox to complete.
2. **Return** — create a PAID sale, then `/returns` → "New return" → pick sale →
   pick product → save. Verify:
   - stock increased (Inventory)
   - ledger shows a refund EXPENSE (Finance)
   - sale total / profit updated (Sales)
   - activity log records a `RETURN` entry
3. **Dashboard** — reload `/dashboard`, the top row shows Today's Sales / Profit /
   Pending Payments using the new aggregated fields.
4. **Backup** — `/backup` → "Download backup (.json)". Save it. Delete a test
   record. Upload the same file with `Merge` — the deleted record reappears with
   its original ID.
5. **Per-module export** — from the same page, grab a CSV or PDF for each module.
6. **Activity log** — any of the actions above show up at `/activity`, filterable
   by user / action / entity / date range.

---

## 7. Known limitations

- **Restore auth**: the current restore requires `ROLE_ADMIN` only. If you run
  restores in a CI/CD pipeline, scope a dedicated service account.
- **Excel format**: the `.xlsx` endpoint emits SpreadsheetML 2003 to avoid the
  Apache POI dependency weight. Swap in `spring-boot-starter-poi` + a proper POI
  writer if true `.xlsx` OOXML is required.
- **Audit log retention**: no automatic pruning — truncate via SQL / H2 console if
  the table grows large.
