# Getting Started — CRM + Inventory + Accounting

A step-by-step guide to run this project locally on **Windows**. It covers prerequisites,
starting the backend and frontend, login credentials, and troubleshooting.

> Stack: **Spring Boot 3.5** (Java 24) backend + **React 18 / Vite / Tailwind** frontend, **H2** file database.

---

## 1. Prerequisites

| Tool | Required version | Check command |
|---|---|---|
| JDK | 17+ (project builds on **Java 24**) | `java -version` |
| Node.js | 18+ (tested on **22**) | `node -v` |
| npm | 9+ (tested on **11**) | `npm -v` |
| Maven | 3.9+ | bundled in repo — no install needed |

> **Maven is bundled** at `tools\apache-maven-3.9.9\`. You do **not** need a system Maven install.
> The commands below call it by its full path: `C:\crm\tools\apache-maven-3.9.9\bin\mvn.cmd`.

---

## 2. Project layout

```
crm/
├─ backend/          Spring Boot 3 + JPA + H2   (port 8080)
│  └─ src/main/java/com/crm/{auth,customer,product,sale,purchase,finance,report,config,common}
├─ frontend/         Vite + React 18 + Tailwind (port 5173)
│  └─ src/{pages,components,api,lib}
├─ tools/            Bundled Apache Maven 3.9.9
└─ docs/             Architecture + this guide
```

---

## 3. Start the backend (port 8080)

Open a terminal (PowerShell) and run:

```powershell
cd C:\crm\backend
C:\crm\tools\apache-maven-3.9.9\bin\mvn.cmd spring-boot:run
```

**What happens on first start:**
- Creates an H2 **file** database at `backend\data\crmdb.*`
- Seeds two login users (`admin`, `staff`) — always upserted on every start
- Seeds demo data (3 customers, 4 products, 5 sales) **only if the DB is empty**

**You'll know it's up when you see:**
```
Tomcat started on port 8080 (http) with context path '/'
Started CrmApplication in ~20 seconds
```

**Useful URLs:**
- API base: <http://localhost:8080/api>
- H2 console: <http://localhost:8080/h2>
  - JDBC URL: `jdbc:h2:file:./data/crmdb`
  - User: `sa` — Password: *(blank)*

> The startup log prints a line like `Using generated security password: ...`.
> **Ignore it** — this app uses JWT auth with seeded users, not that generated password.

---

## 4. Start the frontend (port 5173)

Open a **second** terminal:

```powershell
cd C:\crm\frontend
npm install      # first time only
npm run dev
```

**You'll know it's up when you see:**
```
VITE v5.x  ready in ~3000 ms
➜  Local:   http://localhost:5173/
```

Then open **<http://localhost:5173>** in your browser.
Vite proxies all `/api` calls to the backend at `http://localhost:8080`.

> Start the **backend first**, then the frontend. The frontend needs the API running for login and data.

---

## 5. Login credentials

The backend seeds these accounts on every startup (`config/DataSeeder.java`):

| Username | Password | Role | Access |
|---|---|---|---|
| `admin` | `admin123` | ADMIN | Full access |
| `staff` | `staff123` | STAFF | Limited |

> **Log in with the _username_ (`admin`), not an email address.** Sending an email in the
> username field returns `401 Invalid username or password`.

Quick test of the login API from a terminal:

```powershell
curl -X POST http://localhost:8080/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"username\":\"admin\",\"password\":\"admin123\"}'
```

A successful response returns a JSON `{ token, user }` with HTTP 200.

---

## 6. Stopping the servers

- In each terminal, press **Ctrl + C**.
- Or stop by port from any PowerShell terminal:

```powershell
foreach ($p in 8080,5173) {
  Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
}
```

---

## 7. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `401` on `/api/auth/login` | Wrong username/password, or using email as username | Use `admin` / `admin123` (username, not email) |
| `401` on other `/api/*` calls | Missing/expired JWT | Log in again; the frontend sends the token automatically |
| Port 8080 already in use | Old backend still running | Stop it (section 6) or change `server.port` in `application.yml` |
| Port 5173 already in use | Old Vite still running | Stop it (section 6); Vite will otherwise pick the next free port |
| Frontend loads but no data | Backend not running | Start the backend first, then refresh |
| `mvn` not recognized | Using system Maven | Use the bundled full path: `C:\crm\tools\apache-maven-3.9.9\bin\mvn.cmd` |
| Want a clean database | Stale/seeded data | Stop backend, delete `backend\data\crmdb.*`, restart (re-seeds) |

---

## 8. Quick reference

| | Backend | Frontend |
|---|---|---|
| Directory | `C:\crm\backend` | `C:\crm\frontend` |
| Start | `...\mvn.cmd spring-boot:run` | `npm run dev` |
| Port | 8080 | 5173 |
| URL | <http://localhost:8080/api> | <http://localhost:5173> |

For architecture, schema, business rules, and the full API list, see
[`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) and the root [`README.md`](../README.md).
