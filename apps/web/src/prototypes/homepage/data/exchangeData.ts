export interface MarketPair {
  symbol: string
  base: string
  quote: string
  price: number
  change24h: number
  volume24h: string
  spread: string
}

export interface OrderBookLevel {
  price: number
  size: number
  total: number
  depthPct: number
}

export interface ArchitectureStage {
  id: string
  service: string
  appPath: string
  tech: string
  role: string
  detail: string
}

export interface GlossaryItem {
  term: string
  definition: string
}

export const MARKET_PAIRS: MarketPair[] = [
  {
    symbol: 'BTC-USDC',
    base: 'BTC',
    quote: 'USDC',
    price: 94280.5,
    change24h: 2.41,
    volume24h: '$418.6M',
    spread: '0.50'
  },
  {
    symbol: 'ETH-USDC',
    base: 'ETH',
    quote: 'USDC',
    price: 3412.2,
    change24h: 1.84,
    volume24h: '$192.3M',
    spread: '0.15'
  },
  {
    symbol: 'SOL-USDC',
    base: 'SOL',
    quote: 'USDC',
    price: 214.85,
    change24h: -0.62,
    volume24h: '$84.1M',
    spread: '0.02'
  }
]

export const ORDER_BOOK_ASKS: OrderBookLevel[] = [
  { price: 94283.0, size: 1.42, total: 3.89, depthPct: 86 },
  { price: 94282.0, size: 0.95, total: 2.47, depthPct: 58 },
  { price: 94281.5, size: 0.84, total: 1.52, depthPct: 38 },
  { price: 94281.0, size: 0.68, total: 0.68, depthPct: 20 }
]

export const ORDER_BOOK_BIDS: OrderBookLevel[] = [
  { price: 94280.5, size: 0.74, total: 0.74, depthPct: 22 },
  { price: 94280.0, size: 1.18, total: 1.92, depthPct: 44 },
  { price: 94279.0, size: 1.31, total: 3.23, depthPct: 70 },
  { price: 94278.0, size: 1.64, total: 4.87, depthPct: 92 }
]

export const ARCHITECTURE_STAGES: ArchitectureStage[] = [
  {
    id: 'api',
    service: 'API Gateway',
    appPath: 'apps/api',
    tech: 'Express 5 · JWT · Redis Streams',
    role: 'Ingress & Validation',
    detail: 'Verifies JWT auth, validates order payloads, and appends commands to orders:stream via XADD.'
  },
  {
    id: 'engine',
    service: 'Matching Engine',
    appPath: 'apps/engine',
    tech: 'Single-threaded FIFO · WAL · Snapshots',
    role: 'Deterministic Execution',
    detail: 'Appends to wal.jsonl with fsync before mutating state, matches price-time FIFO, and checkpoints snapshot.json.'
  },
  {
    id: 'websocket',
    service: 'WebSocket Fanout',
    appPath: 'apps/websocket',
    tech: 'ws · Redis Pub/Sub',
    role: 'Live Market Data',
    detail: 'Subscribes to market:depth and market:trades channels to stream sub-second updates to connected traders.'
  },
  {
    id: 'db-worker',
    service: 'DB Worker',
    appPath: 'apps/db-worker',
    tech: 'Prisma · PostgreSQL · TimescaleDB',
    role: 'Async Persistence',
    detail: 'Consumes db:stream with idempotent upserts for orders, balances, and time-series candlestick data.'
  }
]

export const RELIABILITY_PILLARS = [
  {
    title: 'Redis Streams Consumer Groups',
    description: 'Persistent engine-group and db-worker-group queues drain pending entries before consuming new messages and XACK only after durable processing.'
  },
  {
    title: 'Write-Ahead Log & Atomic Snapshots',
    description: 'Every mutating command receives a monotonic sequence ID and fsyncs to wal.jsonl before matching; restarts replay from snapshot.json with zero duplicate fills.'
  },
  {
    title: 'Idempotent Persistence',
    description: 'Deterministic orderId and tradeId keys allow safe replay across PostgreSQL and TimescaleDB without double-crediting balances.'
  }
]

export const TRADING_GLOSSARY: GlossaryItem[] = [
  {
    term: 'Limit Order',
    definition: 'Buy or sell an asset at a specific price or better; rests on the book if not immediately matched.'
  },
  {
    term: 'Order Book',
    definition: 'Price-time (FIFO) priority list of resting BUY bids (highest first) and SELL asks (lowest first).'
  },
  {
    term: 'Spread',
    definition: 'The price difference between the best ask and the best bid on the active book.'
  },
  {
    term: 'Maker / Taker',
    definition: 'A maker adds liquidity by resting an order; a taker removes liquidity by matching against resting orders.'
  }
]
