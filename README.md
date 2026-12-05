# CryptoLattice — Distributed Centralised Exchange

CryptoLattice is an end-to-end, distributed centralised cryptocurrency exchange built as a `pnpm` + Turborepo TypeScript monorepo. It separates API ingress, single-threaded deterministic order matching, real-time WebSocket market-data fanout, and asynchronous database persistence across independent services connected by **Redis Streams**, **Redis Pub/Sub**, and an **append-only Write-Ahead Log (WAL)**.

---

## System Architecture

```mermaid
flowchart LR
    Web["Web UI (apps/web)"] -->|"HTTP REST + JWT"| API["API Gateway (apps/api)"]
    MM["Market Maker (apps/market-maker)"] -->|"HTTP REST + JWT"| API
    API -->|"XADD orders:stream"| RStream["Redis Streams (orders:stream)"]
    API <-->|"SUBSCRIBE / PUBLISH clientId"| RPub["Redis Pub/Sub"]
    RStream -->|"XREADGROUP engine-group"| Engine["Matching Engine (apps/engine)"]
    Engine -->|"Append before match"| WAL["Write-Ahead Log (wal.jsonl)"]
    Engine -->|"Atomic checkpoint"| Snap["Snapshot (snapshot.json)"]
    Engine -->|"PUBLISH clientId"| RPub
    Engine -->|"PUBLISH market:depth / market:trades"| RPub
    Engine -->|"XADD db:stream"| DBStream["Redis Streams (db:stream)"]
    RPub -->|"SUBSCRIBE market:*"| WS["WebSocket Server (apps/websocket)"]
    WS -->|"Live depth, trades, tickers"| Web
    DBStream -->|"XREADGROUP db-worker-group"| Worker["DB Worker (apps/db-worker)"]
    Worker -->|"Idempotent upsert"| PG["PostgreSQL (Prisma)"]
    Worker -->|"Time-series trades"| TS["TimescaleDB"]
```

---

## End-to-End Order Lifecycle

```mermaid
sequenceDiagram
    participant Client as Web / Market Maker
    participant API as API (apps/api)
    participant Stream as Redis Stream (orders:stream)
    participant Engine as Matching Engine (apps/engine)
    participant WAL as WAL (wal.jsonl)
    participant DBStream as Redis Stream (db:stream)
    participant Worker as DB Worker (apps/db-worker)
    participant WS as WebSocket (apps/websocket)

    Client->>API: POST /api/v1/order
    API->>API: Verify JWT & validate order input
    API->>Stream: XADD orders:stream { clientId, CREATE_ORDER }
    Engine->>Stream: XREADGROUP engine-group
    Engine->>WAL: Append & fsync entry (seq, streamId, orderId)
    Engine->>Engine: Lock funds, match price-time FIFO, settle & refund
    Engine->>API: PUBLISH clientId (ORDER_PLACED)
    API-->>Client: 201 Created { orderId, executed, fills }
    Engine->>WS: PUBLISH market:depth:* & market:trades:*
    Engine->>DBStream: XADD db:stream (BALANCE_UPDATED, ORDER_ADDED, TRADE_ADDED)
    Engine->>Engine: Save snapshot.json (walSeq, lastStreamId)
    Engine->>Stream: XACK orders:stream
    Worker->>DBStream: XREADGROUP db-worker-group
    Worker->>Worker: Idempotent Prisma upserts & Timescale insert
    Worker->>DBStream: XACK db:stream
```

---

## Components Breakdown

| Package / App | Role | Key Technologies |
|---|---|---|
| `apps/api` (`backend`) | REST API gateway, JWT auth, input validation, order/wallet/depth/market routes | Express 5, JWT, bcrypt, Redis Streams + Pub/Sub, `@repo/db` |
| `apps/engine` (`engine`) | Single-threaded in-memory price-time priority matching engine, balance ledger, WAL & snapshot recovery | TypeScript, Redis Streams + Pub/Sub, `fs` WAL/Snapshots, `@repo/db` |
| `apps/db-worker` | Asynchronous persistence consumer for orders, trades, balances, and candlestick aggregation | Redis Streams, `@repo/db` (Prisma), `pg` (TimescaleDB) |
| `apps/websocket` | Real-time market data streaming server (`DEPTH_UPDATE`, `TRADE_UPDATE`) | `ws`, Redis Pub/Sub |
| `apps/web` | Trading UI with order book, depth/candle charts, balances, and order history | React 18, Vite, Tailwind CSS, Recharts |
| `apps/market-maker` | Automated liquidity bot placing and cancelling orders via REST | TypeScript, `axios` |
| `packages/database` (`@repo/db`) | Shared PostgreSQL schema and Prisma client | Prisma 7, `@prisma/adapter-pg`, PostgreSQL |

---

## Reliability, Crash Recovery & Idempotency

1. **Redis Streams (`orders:stream` & `db:stream`)**
   - Replaces fire-and-forget list pops (`LPUSH`/`BRPOP`) with persistent consumer groups (`engine-group`, `db-worker-group`).
   - On startup, both `apps/engine` and `apps/db-worker` drain unacknowledged pending entries (`id: "0"`) before consuming new messages (`id: ">"`).
   - Messages are acknowledged (`XACK`) only after durable processing completes.

2. **Engine Write-Ahead Log (`wal.jsonl`) + Snapshot Checkpoints (`snapshot.json`)**
   - Every state-mutating command (`CREATE_ORDER`, `CANCEL_ORDER`, `DEPOSIT`, `WITHDRAW`, `CLAIM_BALANCE`) is assigned a monotonic `seq` (and deterministic `orderId` for `CREATE_ORDER`) and flushed (`fsyncSync`) to `wal.jsonl` **before** matching mutates in-memory state.
   - `snapshot.json` is written atomically (`*.tmp` + `renameSync`) and records `{ walSeq, lastStreamId, orderbooks, balances }`.
   - On restart:
     1. The engine loads `snapshot.json` (or hydrates from PostgreSQL via `@repo/db` if no snapshot exists).
     2. It replays all WAL entries with `seq > walSeq` in order (suppressing duplicate Pub/Sub and `db:stream` emissions during replay).
     3. Any pending `orders:stream` entries whose `streamId` is already recorded in the WAL/snapshot are acknowledged and skipped without double-execution.

3. **Idempotent DB Worker Writes**
   - `ORDER_ADDED`: `prisma.order.upsert` keyed by `orderId`.
   - `BALANCE_UPDATED`: `prisma.balance.upsert` keyed by `(userId, asset)`.
   - `TRADE_ADDED`: `prisma.trade.upsert` keyed by deterministic `${market}:${tradeId}` (with `@@unique([market, tradeId])` in Prisma).

---

## Local Trading UI Integration & Setup

1. Configure PostgreSQL in `packages/database/.env` and apply the Prisma schema:
   ```bash
   pnpm --filter @repo/db db:generate
   pnpm --filter @repo/db db:push
   ```
2. Copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL`, `REDIS_URL`, `WEB_ORIGIN`, and a unique, long `JWT_SECRET`. Never use an example JWT secret in a deployed environment.
3. Configure `apps/engine/.env` and `apps/websocket/.env` with the same `REDIS_URL` (`apps/engine/.env.example` and `apps/websocket/.env.example` show expected variables). Optional engine recovery paths: `SNAPSHOT_PATH` (default `./snapshot.json`) and `WAL_PATH` (default `./wal.jsonl`).
4. Start Redis and PostgreSQL, then run the backend services in separate terminals:
   ```bash
   pnpm --filter backend dev
   pnpm --filter engine dev
   pnpm --filter websocket dev
   pnpm --filter db-worker dev
   ```
5. Start the web app:
   ```bash
   pnpm --filter web dev
   ```
   The frontend defaults to `http://localhost:3001/api/v1` and `ws://localhost:8081` (override via `VITE_API_URL` / `VITE_WS_URL` in `apps/web/.env`).

### Docker Compose
To run the full stack with Docker:
```bash
docker compose up --build
```

---

## Core Trading & Finance Glossary

- **Limit Order**: Buy or sell an asset at a specific price or better; rests on the book if not immediately matched.
- **Order Book**: Price-time (FIFO) priority list of resting `BUY` (bids, highest price first) and `SELL` (asks, lowest price first) orders.
- **Spread**: Difference between the best ask price and best bid price.
- **Maker / Taker**: A maker adds liquidity by resting an order on the book; a taker removes liquidity by matching against resting orders at the maker's price.
- **Depth**: Aggregated remaining order quantity at each price level.
