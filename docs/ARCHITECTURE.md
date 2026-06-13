# CRM + Inventory + Accounting — Architecture

## Modules
- **Dashboard** — KPIs (sales, profit, stock value, customers), charts
- **Inventory** — products, stock-on-hand, low-stock alerts
- **Sales** — sales orders, auto stock-down, profit calc
- **Purchases** — purchase orders, auto stock-up, cost tracking
- **Customers** — contacts + credit balance
- **Finance** — ledger entries (income/expense) auto-posted from sales/purchases
- **Reports** — sales by period, top products, profit summary

## Stack
- **Backend**: Spring Boot 3 (Java 17), Spring Data JPA, H2 (dev), Maven
- **Frontend**: React 18 + Vite + Tailwind CSS, Recharts, React Router, Axios
- **DB**: H2 file-based (swap to Postgres later with one property change)

## Database schema (high level)

```
customer(id, name, email, phone, address, credit_balance, created_at)
product(id, sku, name, category, unit_price, cost_price, stock, reorder_level, created_at)
sale(id, customer_id, sale_date, total, profit, status, notes)
sale_item(id, sale_id, product_id, quantity, unit_price, cost_price, line_total)
purchase(id, supplier_name, purchase_date, total, status, notes)
purchase_item(id, purchase_id, product_id, quantity, unit_cost, line_total)
ledger_entry(id, entry_date, type[INCOME|EXPENSE], category, amount, ref_type, ref_id, note)
```

## Key business rules
- **On sale create** → decrement `product.stock` by item qty; insert INCOME ledger entry; line profit = (unit_price − cost_price) × qty.
- **On purchase create** → increment `product.stock`; update product.cost_price to latest; insert EXPENSE ledger entry.
- **Customer credit** → if sale status=CREDIT, `customer.credit_balance += total`; payment endpoint reduces balance + inserts INCOME.
- **Low-stock alert** when `stock <= reorder_level`.

## REST API

Base: `/api`

| Method | Path | Purpose |
|---|---|---|
| GET/POST | `/customers`, `/customers/{id}` | CRUD customer |
| GET/POST | `/products`, `/products/{id}` | CRUD product |
| GET | `/products/low-stock` | Products below reorder |
| GET/POST | `/sales`, `/sales/{id}` | Create sale (with items), list |
| GET/POST | `/purchases`, `/purchases/{id}` | Create purchase (with items) |
| GET | `/finance/ledger` | Ledger entries |
| GET | `/reports/dashboard` | Summary KPIs |
| GET | `/reports/sales-trend?days=30` | Daily sales series |
| GET | `/reports/top-products` | Top selling products |

## Folder layout

```
crm/
├─ backend/                    # Spring Boot
│  └─ src/main/java/com/crm/
│     ├─ customer/  product/  sale/  purchase/  finance/  report/
│     ├─ common/               # DTOs, errors, helpers
│     └─ config/               # CORS, data seed
├─ frontend/                   # Vite + React + Tailwind
│  └─ src/
│     ├─ pages/                # Dashboard, Inventory, Sales, ...
│     ├─ components/           # Sidebar, Card, StatCard, Table, Modal
│     ├─ api/                  # axios client + per-module endpoints
│     └─ hooks/  lib/
└─ docs/
```

## UI design system
- **Colors**: indigo-600 primary, slate-900 text, slate-50 surface, emerald/rose accents
- **Typography**: Inter, 14px base, tight headings
- **Components**: rounded-2xl cards, soft shadow (shadow-sm/shadow-md), generous padding
- **Layout**: collapsible sidebar (desktop) + bottom nav (mobile), max-width 1400px
- **Motion**: 150ms hover transitions, subtle scale on cards
