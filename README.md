# ArthaDesk

**Event-Sourced Indian NSE Paper-Trading & Portfolio Analytics Platform**

ArthaDesk is a full-stack stock trading sandbox built for Indian National Stock Exchange (NSE) equities. Every user receives a `₹1,00,000.00` virtual INR wallet backed by an **append-only event-sourced ledger**, row-locked atomic order execution, automated limit-order matching, Redis caching, Celery background workers, Prometheus + Grafana observability, and a TypeScript React frontend.

---

## Why This Project Exists

Most student trading apps mutate a single `balance` column in place — leaving zero audit trail, race conditions under concurrent requests, and no way to prove how a user's balance was reached.

ArthaDesk models core financial-ledger invariants:
- **Deterministic Event Sourcing & Replay:** Every rupee and share movement appends an immutable event to the `events` table (`14` distinct `EventType` variants). Calling `GET /users/me/wallet/replay` replays a user's full event history from event `#1` and verifies `replayed_available_cash == projected_available_cash` (`in_sync: true`).
- **Pessimistic Row Locking (`SELECT ... FOR UPDATE`):** Prevents double-spending cash or overselling shares when concurrent orders hit the API.
- **Limit Order Cash/Share Reservation & Spare-Change Refunds:** Open `LIMIT BUY` orders lock `limit_price * quantity + fee`; if market price crosses below `limit_price`, the fill executes at the better market price and refunds the difference to `available_cash`. Open `LIMIT SELL` orders lock shares (`locked_qty`) until filled or cancelled.

---

## Key Features

### Trading & Ledger Engine
- **Sandbox Onboarding:** Registration initializes a `₹1,00,000.00` virtual wallet and logs `SANDBOX_INITIALIZED`. Users can top up virtual funds (`POST /users/me/deposit`) or trigger a full 1-click sandbox reset (`POST /users/me/reset`, logged as `SANDBOX_RESET`).
- **Market & Limit Orders:** Supports `BUY`/`SELL` across `MARKET` and `LIMIT` orders with simulated brokerage (`0.05%` fee rate, `₹1.00` minimum fee).
- **Weighted Average Cost Basis & Realized P&L:** Tracks `avg_buy_price`, `invested_value`, `current_value`, `unrealized_pnl`, and fee-adjusted `realized_pnl`.
- **Automatic Limit Matching:** Every stock price refresh checks all `OPEN` limit orders against live quotes (`<= limit_price` for buys, `>= limit_price` for sells) and fills qualifying orders automatically.

### Market Data, Background Workers & Caching
- **11 Seeded NSE Symbols:** `RELIANCE`, `TCS`, `HDFCBANK`, `INFY`, `ICICIBANK`, `ITC`, `SBIN`, `WIPRO`, `BHARTIARTL`, `LT`, plus `NIFTY50` (`^NSEI`) benchmark index.
- **Live Quotes & Multi-Range History:** Powered by `yfinance` with `1D`, `1W`, `1M`, `1Y`, and `ALL` chart histories (`GET /stocks/{symbol}/history`) and DB fallback.
- **Company News Feed:** Per-stock and market-wide news articles with thumbnails (`GET /stocks/news/feed`, `POST /stocks/refresh-news`).
- **Redis Caching:** Caches stock list, stock detail, and historical series with automatic invalidation on price/news refreshes.
- **Celery Worker + Beat:** Runs `app.tasks.task_refresh_prices` every `60s` and `app.tasks.task_refresh_news` every `900s` (`15m`), plus on-demand async triggering via `POST /stocks/refresh-prices-async`.

### Frontend Experience
- **Public Landing Page:** Smooth-scrolling feature walkthrough with scroll-spy navigation, scroll progress bar, interactive NSE quote preview, and order cost preview.
- **Auth & Recovery:** Split-layout Sign In, Register (with sandbox explanation), and Forgot/Reset Password flow.
- **Authenticated Workspace:** Dashboard, Portfolio (allocation breakdown, P&L, event replay audit), Markets (search, sector filter, watchlist with mobile swipe actions & pull-to-refresh), Stock Detail (interactive crosshair Recharts + news), Trade (order ticket with hold-to-confirm guard + order/trade history), News feed, and Settings (deposit, reset, shortcuts).
- **Theme & Accessibility:** Light, Dark, and System theme switcher persisted without initial flash, `Cmd/Ctrl + K` command palette, `tabular-nums` (`JetBrains Mono`) for financial values, and `prefers-reduced-motion` support.

---

## System Architecture

```mermaid
flowchart LR
    Browser["React + TypeScript SPA<br/>(Nginx :80)"] -->|REST + JWT| API["FastAPI Backend<br/>(Uvicorn :8000)"]
    API -->|Row-Locked SQL + Events| PG[("PostgreSQL 16<br/>(Docker :5433 / :5432)")]
    API -->|Cache & Rate Metrics| Redis[("Redis 7<br/>(:6379)")]
    API -->|Enqueue Async Task| Redis
    Beat["Celery Beat<br/>(60s Prices / 15m News)"] -->|Schedule| Redis
    Redis -->|Consume Tasks| Worker["Celery Worker"]
    Worker -->|Update Prices, News & Limit Fills| PG
    Worker -->|Yahoo Finance / News API| Ext["External Market & News Feeds"]
    Prom["Prometheus<br/>(:9090)"] -->|Scrape /metrics| API
    Graf["Grafana<br/>(:3000)"] -->|PromQL Queries| Prom
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend API** | Python 3.12, FastAPI 0.115, Uvicorn, Pydantic v2, pydantic-settings |
| **Database & ORM** | PostgreSQL 16, SQLAlchemy 2.0, `psycopg` 3 |
| **Caching & Async Jobs** | Redis 7, Celery 5.7 (Worker + Beat) |
| **Auth & Security** | JWT (`PyJWT`), PBKDF2-SHA256 / password hashing, single-use password reset tokens |
| **Market Data** | `yfinance`, `BeautifulSoup4`, `httpx` / `requests` |
| **Observability** | Prometheus (`prometheus-fastapi-instrumentator`, `prometheus_client`), Grafana 11 |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, TanStack Query v5, React Router v7, Framer Motion, Recharts, Radix UI, Axios, Lucide React |
| **Containers & CI** | Docker (multi-stage Nginx build + slim non-root Python image), Docker Compose, GitHub Actions (`pytest`, `oxlint`, `tsc -b && vite build`) |

---

## Project Structure

```text
ArthaDesk/
├── .github/workflows/
│   └── ci.yml                  # GitHub Actions: backend pytest + frontend lint/build
├── monitoring/
│   └── prometheus.yml          # Prometheus scrape config targeting backend:8000/metrics
├── backend/
│   ├── Dockerfile              # Python 3.12-slim non-root image for API & Celery
│   ├── .dockerignore
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py             # FastAPI app, lifespan seeding, CORS, /metrics, /health
│   │   ├── config.py           # Environment config via pydantic-settings
│   │   ├── constants.py        # EventType (14), OrderSide, OrderType, OrderStatus
│   │   ├── database.py         # SQLAlchemy engine & SessionLocal
│   │   ├── models.py           # 10 ORM models (User, Wallet, Event, Stock, Order, Trade, etc.)
│   │   ├── schemas.py          # Pydantic request/response schemas
│   │   ├── auth.py             # JWT auth & password helpers
│   │   ├── cache.py            # Redis helper client
│   │   ├── metrics.py          # Custom Prometheus counters
│   │   ├── seed.py             # Seeds 10 NSE equities + NIFTY50 benchmark
│   │   ├── celery_app.py       # Celery broker & Beat periodic schedule
│   │   ├── tasks.py            # Celery background refresh tasks
│   │   ├── routers/            # auth, users, stocks, orders endpoints
│   │   └── services/           # trading engine, portfolio P&L, market_data, news_data
│   └── tests/
│       ├── conftest.py         # Test DB fixture using arthadesk_test_db
│       └── test_trading.py     # 10 integration tests (orders, locking, replay, reset, news)
├── frontend/
│   ├── Dockerfile              # Multi-stage Node 22 build -> Nginx 1.27-alpine
│   ├── nginx.conf              # Gzip, immutable asset cache, SPA fallback to /index.html
│   ├── .dockerignore
│   ├── package.json
│   └── src/
│       ├── api/                # Axios client + typed endpoint wrappers
│       ├── components/         # UI primitives, AppShell, Cmd+K palette, StockChart, OrderTicket
│       ├── context/            # AuthContext & ThemeContext (Light/Dark/System)
│       ├── hooks/              # Watchlist hook
│       ├── pages/              # LandingPage, Auth pages, and 7 authenticated app screens
│       ├── styles/tokens.css   # Warm neutral light/dark CSS design tokens
│       └── types/api.ts        # Strict TypeScript API interfaces
├── docker-compose.yml          # Full 8-container local/production stack
└── .env.example                # Root environment variable template
```

---

## Database Schema Overview

Core tables defined in `backend/app/models.py`:
- `users` & `wallets` — User accounts paired 1:1 with `available_cash` and `locked_cash`.
- `events` — Append-only ledger storing `event_type`, `amount`, `balance_after`, `stock_symbol`, `quantity`, and JSON `metadata_json`.
- `stocks`, `stock_prices`, `company_news` — NSE instruments, historical price snapshots, and company news articles.
- `holdings` — Per-user share positions tracking `available_qty`, `locked_qty`, and `avg_buy_price`.
- `orders` & `trades` — Open/filled/cancelled order lifecycle and immutable trade execution records (`gross_amount`, `fee`, `net_amount`, `realized_pnl`).
- `password_reset_tokens` — Expiring single-use recovery tokens.

---

## API Endpoints

Interactive Swagger docs are served at `GET /docs` when running the backend.

| Group | Method & Path | Description |
|---|---|---|
| **Health & Metrics** | `GET /health` | Verifies API and PostgreSQL connectivity |
| | `GET /metrics` | Exposes Prometheus HTTP & custom trading/cache metrics |
| **Auth** | `POST /auth/login` | OAuth2 password login returning JWT bearer token |
| | `GET /auth/me` | Current authenticated user and wallet state |
| | `POST /auth/forgot-password` | Generates single-use password reset token (`dev_reset_token` in dev mode) |
| | `POST /auth/reset-password` | Resets password using valid token |
| **Users & Sandbox** | `POST /users` | Register account and credit `₹1,00,000.00` virtual balance |
| | `POST /users/me/deposit` | Deposit additional virtual INR |
| | `POST /users/me/reset` | Reset sandbox wallet to `₹1,00,000.00`, clear holdings, cancel open orders |
| | `GET /users/me/portfolio` | Holdings, invested vs live value, unrealized/realized P&L, net worth |
| | `GET /users/me/wallet/replay` | Replays `events` ledger and checks cash projection sync |
| | `GET /users/me/events` | Returns chronological user ledger events |
| **Stocks & News** | `GET /stocks` | List seeded NSE stocks (filterable by `sector`, `include_benchmark`) |
| | `GET /stocks/{symbol}` | Quote detail, stored prices, and company news |
| | `GET /stocks/{symbol}/history` | Historical chart points (`1D`, `1W`, `1M`, `1Y`, `ALL`) |
| | `GET /stocks/news/feed` | News feed across all stocks or filtered by `?symbol=` |
| | `POST /stocks/refresh-prices` | Refresh live NSE prices and match open limit orders |
| | `POST /stocks/refresh-prices-async` | Queue background price refresh via Celery |
| | `GET /stocks/tasks/{task_id}` | Inspect Celery async task state/result |
| | `POST /stocks/refresh-news` | Fetch latest company news articles |
| **Orders & Trades** | `POST /orders` | Place `MARKET` or `LIMIT` (`BUY`/`SELL`) order |
| | `GET /orders/user/me` | List user orders |
| | `GET /orders/trades/me` | List executed trades |
| | `POST /orders/{order_id}/cancel` | Cancel an `OPEN` limit order and unlock cash/shares |
| | `POST /orders/match-open` | Manually trigger limit-order matching against current prices |

---

## Quick Start (Docker Compose — Recommended)

Run all 8 containers (`postgres`, `redis`, `backend`, `celery_worker`, `celery_beat`, `frontend`, `prometheus`, `grafana`):

1. **Create `.env` from the example template:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `.env` and set a strong `POSTGRES_PASSWORD` (use alphanumeric/underscore/hyphen characters without `@`, `:`, `#`, `/`, `?`) and `SECRET_KEY`.

2. **Build and launch the full stack:**
   ```powershell
   docker compose up -d --build
   ```

3. **Access the running services:**
   - **Web App (Frontend):** http://localhost
   - **Backend API & Swagger Docs:** http://localhost:8000/docs
   - **Health Check:** http://localhost:8000/health
   - **Prometheus:** http://localhost:9090
   - **Grafana:** http://localhost:3000 (default `admin` / `admin`)

---

## Local Development Setup (Without Full Docker App)

If you want hot-reloading during active development:

### 1. Start Backing Services
```powershell
docker compose up -d redis prometheus grafana
```
*(Ensure local PostgreSQL is running with `arthadesk_db` and `arthadesk_test_db`.)*

### 2. Backend (`C:\CODING\ArthaDesk\backend`)
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
# Configure backend/.env based on backend/.env.example
uvicorn app.main:app --reload
```

Optional Celery worker & scheduler in separate terminals:
```powershell
celery -A app.celery_app worker --loglevel=info --pool=solo
celery -A app.celery_app beat --loglevel=info
```

### 3. Frontend (`C:\CODING\ArthaDesk\frontend`)
```powershell
npm install
npm run dev
```
Open http://localhost:5173.

---

## Environment Variables

### Root `.env` (Docker Compose)
| Variable | Description | Default / Example |
|---|---|---|
| `POSTGRES_DB` | PostgreSQL database name | `arthadesk_db` |
| `POSTGRES_USER` | PostgreSQL username | `arthadesk_user` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `change_me_strong_password` |
| `SECRET_KEY` | JWT signing secret | `change_me_long_random_hex_key` |
| `NEWS_API_KEY` | Optional external news API key | `""` |
| `ENVIRONMENT` | `development` or `production` | `production` |
| `CORS_ORIGIN` | Comma-separated allowed browser origins | `http://localhost,http://localhost:5173,http://127.0.0.1:5173` |
| `VITE_API_URL` | Backend URL baked into Vite bundle at build time | `http://localhost:8000` |
| `GRAFANA_USER` | Grafana admin username | `admin` |
| `GRAFANA_PASSWORD` | Grafana admin password | `admin` |

---

## Testing & CI Checks

### Backend Integration Tests
Requires PostgreSQL running with `arthadesk_test_db` accessible using the credentials in `DATABASE_URL` (`conftest.py` resets tables cleanly per test):
```powershell
cd backend
pytest -v
```

### Frontend Type-Check, Build & Lint
```powershell
cd frontend
npm run lint
npm run build
```

### Continuous Integration
GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) automatically runs on every push and pull request to `main`:
- **`backend-tests`:** Spins up `postgres:16-alpine` and `redis:7-alpine`, installs `backend/requirements.txt`, and executes `pytest -v`.
- **`frontend-check`:** Runs `npm ci`, `npm run lint`, and `npm run build` (`tsc -b && vite build`).

---

## Observability (Prometheus & Grafana)

FastAPI exposes HTTP metrics (`http_requests_total`, latency histograms) alongside two custom domain counters defined in `backend/app/metrics.py` at `GET /metrics`:
- `arthadesk_orders_total{side, order_type, status}` — Tracks placed and cancelled orders.
- `arthadesk_cache_events_total{endpoint, result}` — Tracks Redis cache hits and misses across stock endpoints.

---

## Disclaimer

ArthaDesk is an educational paper-trading simulator. All balances, orders, fees, and trades use simulated virtual Indian Rupees and do not constitute investment advice or live brokerage execution.
