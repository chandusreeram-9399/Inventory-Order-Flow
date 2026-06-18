# Nexus Ops — Inventory & Order Management System

A full-stack Inventory & Order Management System for managing products, customers, orders, and inventory tracking.

## Run & Operate

- `cd /home/runner/workspace && DATABASE_URL=$DATABASE_URL uvicorn app.main:app --host 0.0.0.0 --port 8080 --reload --app-dir backend` — run the Python FastAPI backend
- `pnpm --filter @workspace/inventory-app run dev` — run the React frontend (port from workflow)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- **Backend**: Python 3.12 + FastAPI + SQLAlchemy + psycopg2
- **Frontend**: React + Vite + TanStack Query + wouter
- **DB**: PostgreSQL (tables auto-created on startup)
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Containerization: Docker + Docker Compose

## Where things live

- `backend/` — Python FastAPI backend
  - `backend/app/main.py` — FastAPI application entry point
  - `backend/app/models/` — SQLAlchemy ORM models
  - `backend/app/routers/` — Route handlers (products, customers, orders, dashboard)
  - `backend/app/database.py` — DB connection & session
  - `backend/requirements.txt` — Python dependencies
- `artifacts/inventory-app/` — React frontend
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/api-client-react/` — Generated React Query hooks
- `docker-compose.yml` — Orchestrates frontend + backend + PostgreSQL
- `backend/Dockerfile` — Production-ready Python backend image
- `frontend/Dockerfile` — Multi-stage React build with nginx
- `.env.example` — Environment variable template

## Architecture decisions

- Python FastAPI serves at `/api` prefix via the existing api-server workflow slot
- SQLAlchemy ORM with `Base.metadata.create_all()` for zero-migration dev setup
- Orval generates typed React Query hooks from the OpenAPI spec — frontend never writes raw fetch calls
- Docker Compose wires frontend (nginx) → backend (uvicorn) → PostgreSQL with named volumes
- Low-stock threshold is 10 units (configurable in `backend/app/routers/dashboard.py`)

## Product

- **Dashboard** — real-time summary: total products/customers/orders/revenue + low-stock alerts + recent orders
- **Products** — CRUD with unique SKU enforcement, quantity tracking, low-stock highlighting
- **Customers** — create/list/delete with unique email enforcement
- **Orders** — multi-item order creation with automatic stock deduction, insufficient-stock validation, total calculation

## Business Rules

- Product SKU must be unique (409 on conflict)
- Customer email must be unique (409 on conflict)
- Orders cannot be placed if stock is insufficient (400 with clear message)
- Creating an order automatically deducts stock from each product
- Order total is calculated by the backend (unit_price × quantity per item)

## Docker Usage

```bash
cp .env.example .env
# Edit .env: set POSTGRES_PASSWORD
docker-compose up --build
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000/api/docs
```

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After editing the OpenAPI spec, always re-run codegen before starting the frontend
- The Python backend auto-creates tables via `Base.metadata.create_all()` on startup — no migration step needed in dev
- The api-server workflow runs Python uvicorn (not Node.js) in dev mode

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
