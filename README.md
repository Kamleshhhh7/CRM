# CRM + Inventory + Accounting

Full-stack web app: **Spring Boot** backend + **React / Tailwind** frontend.
Modules: Dashboard, Inventory, Sales, Purchases, Customers, Finance, Reports.

## Prerequisites

- JDK 17+
- Maven 3.9+
- Node 18+

## Run locally

### 1. Backend (port 8080)
```bash
cd backend
mvn spring-boot:run
```
- Seeds 3 customers, 4 products, 5 sales on first start.
- H2 console: http://localhost:8080/h2 (JDBC `jdbc:h2:file:./data/crmdb`, user `sa`, no password).

### 2. Frontend (port 5173)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 — Vite proxies `/api` → `http://localhost:8080`.

## What works end-to-end

- **Create a sale** → stock decrements, profit is computed, INCOME ledger entry posted.
- **Create a purchase** → stock increments, cost price updates, EXPENSE ledger entry posted.
- **Credit sales** → increase customer's credit balance (no ledger entry until paid).
- **Low-stock pill** shown when `stock <= reorder_level`.
- **Dashboard KPIs + charts** driven by `/api/reports/*`.

## Project layout

```
crm/
├─ backend/                Spring Boot 3 + JPA + H2
│  └─ src/main/java/com/crm/{customer,product,sale,purchase,finance,report,config,common}
├─ frontend/               Vite + React 18 + Tailwind
│  └─ src/{pages,components,api,lib}
└─ docs/ARCHITECTURE.md    Schema, API list, design system
```

## API (base `/api`)

| Method | Path | Purpose |
|---|---|---|
| GET/POST/PUT/DELETE | `/customers[,/{id}]` | Customer CRUD |
| GET/POST/PUT/DELETE | `/products[,/{id}]` | Product CRUD |
| GET | `/products/low-stock` | Products at/below reorder level |
| GET/POST | `/sales[,/{id}]` | List / create sale (with items) |
| GET/POST | `/purchases[,/{id}]` | List / create purchase |
| GET | `/finance/ledger` | Ledger entries |
| GET | `/reports/dashboard` | KPI summary |
| GET | `/reports/sales-trend?days=N` | Daily totals |
| GET | `/reports/top-products` | Top 5 by quantity |

### Sample: create sale
```bash
curl -X POST http://localhost:8080/api/sales \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": 1,
    "status": "PAID",
    "items": [{ "productId": 1, "quantity": 2 }]
  }'
```

## UI design system

- **Palette** — brand indigo (`#4f46e5`), slate text, emerald/amber/rose accents
- **Typography** — Inter; 14px base, tracked headings
- **Components** — rounded-2xl cards, soft shadows, generous padding
- **Layout** — collapsible sidebar (desktop), bottom nav (mobile), max-width 1400px
- **Motion** — 150 ms hover transitions

## Swap H2 for Postgres

Replace `spring.datasource.*` in `backend/src/main/resources/application.yml`:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/crm
    username: crm
    password: crm
  jpa:
    hibernate:
      ddl-auto: update
```
Add the `org.postgresql:postgresql` dependency to `pom.xml`.
