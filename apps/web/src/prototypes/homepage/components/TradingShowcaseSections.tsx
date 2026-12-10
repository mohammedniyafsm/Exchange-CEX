import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowUp,
  BarChart3,
  BookOpen,
  Command,
  Globe,
  Layers,
  ShieldCheck,
  Zap
} from 'lucide-react'
import clsx from 'clsx'
import { CRYPTO_COINS, CoinGlyph } from './CryptoCoinIcons'

const APPLE_SPRING = { type: 'spring', bounce: 0, duration: 0.36 } as const
const UNIFORM_REVEAL = {
  initial: { opacity: 0.94, y: 10 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.42, ease: [0.23, 1, 0.32, 1] as const }
} as const

const WORKFLOW_STEPS = [
  {
    id: 'connect',
    title: 'Connect Markets',
    description:
      'Stream live order books and balances across spot pairs through a unified REST and WebSocket gateway.'
  },
  {
    id: 'execute',
    title: 'Deterministic Matching',
    description:
      'Orders route through Redis Streams into a single-threaded FIFO engine with predictable price-time priority.'
  },
  {
    id: 'settle',
    title: 'Durable Settlement',
    description:
      'Write-Ahead Logs fsync before state mutates, while idempotent workers persist fills to PostgreSQL and TimescaleDB.'
  }
]

interface Props {
  theme?: 'light' | 'dark'
}

export function TradingShowcaseSections({ theme = 'light' }: Props) {
  const [activeStep, setActiveStep] = useState(0)
  const [selectedCoin, setSelectedCoin] = useState(CRYPTO_COINS[0])
  const isDark = theme === 'dark'

  return (
    <div className={clsx(isDark ? 'bg-[#08090b] text-[#f5f5f5]' : 'bg-white text-slate-950')}>
      {/* Section 1: Clean 3-Card Clickable Trading Workflow */}
      <motion.section id="workflow" {...UNIFORM_REVEAL} className="mx-auto max-w-6xl px-6 py-24">
        <div className="max-w-xl">
          <h2
            className={clsx(
              'text-3xl font-medium tracking-[-0.03em] sm:text-4xl',
              isDark ? 'text-[#ededed]' : 'text-slate-950'
            )}
          >
            From ingress to settlement
          </h2>
          <p className={clsx('mt-3 text-sm leading-relaxed', isDark ? 'text-[#929296]' : 'text-slate-600')}>
            Select a stage below to inspect how CryptoLattice routes, matches, and persists every order.
          </p>
        </div>

        {/* 3 Clickable Visual Cards */}
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {/* Card 1: 15 Real Metallic Token Medallions */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setActiveStep(0)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setActiveStep(0)
            }}
            className={clsx(
              'cursor-pointer rounded-2xl border p-6 transition-colors',
              activeStep === 0
                ? isDark
                  ? 'border-white/30 bg-[#141416]'
                  : 'border-slate-300 bg-white shadow-sm'
                : isDark
                  ? 'border-white/[0.08] bg-[#0e0e10] hover:border-white/[0.16]'
                  : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300'
            )}
          >
            <div className="mx-auto grid max-w-[236px] grid-cols-5 gap-2.5 py-2">
              {CRYPTO_COINS.map((coin) => {
                const isCoinActive = selectedCoin.symbol === coin.symbol
                return (
                  <button
                    key={coin.symbol}
                    type="button"
                    title={coin.name}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedCoin(coin)
                      setActiveStep(0)
                    }}
                    className={clsx(
                      'flex h-10 w-10 items-center justify-center rounded-xl border transition-transform active:scale-[0.95]',
                      isCoinActive
                        ? isDark
                          ? 'border-white/50 bg-[#1c1c1f]'
                          : 'border-slate-900 bg-white'
                        : isDark
                          ? 'border-white/[0.08] bg-[#141416] hover:border-white/25'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                    )}
                  >
                    <CoinGlyph symbol={coin.symbol} className="h-6 w-6" />
                  </button>
                )
              })}
            </div>
          </div>

          {/* Card 2: Clean Order Execution Ticket */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setActiveStep(1)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setActiveStep(1)
            }}
            className={clsx(
              'flex cursor-pointer items-center justify-center rounded-2xl border p-6 transition-colors',
              activeStep === 1
                ? isDark
                  ? 'border-white/30 bg-[#141416]'
                  : 'border-slate-300 bg-white shadow-sm'
                : isDark
                  ? 'border-white/[0.08] bg-[#0e0e10] hover:border-white/[0.16]'
                  : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300'
            )}
          >
            <div
              className={clsx(
                'w-full rounded-xl border p-4',
                isDark ? 'border-white/[0.08] bg-[#18181b]' : 'border-slate-200 bg-white'
              )}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={isDark ? 'text-[#a1a1aa]' : 'text-slate-500'}>
                  Limit Buy · {selectedCoin.pair}
                </span>
                <span className={clsx('text-[11px] font-medium', isDark ? 'text-white/80' : 'text-slate-700')}>
                  FIFO
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CoinGlyph symbol={selectedCoin.symbol} className="h-6 w-6" />
                  <span className="text-[15px] font-medium tracking-tight tabular-nums">
                    0.50 {selectedCoin.symbol}
                  </span>
                </div>
                <Link
                  to={`/trade/${selectedCoin.pair}`}
                  onClick={(e) => e.stopPropagation()}
                  aria-label="Open order in terminal"
                  className={clsx(
                    'flex h-7 w-7 items-center justify-center rounded-full transition-transform active:scale-[0.95]',
                    isDark ? 'bg-[#fafafa] text-[#09090b]' : 'bg-slate-950 text-white'
                  )}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Card 3: WAL & Settlement Status */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setActiveStep(2)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setActiveStep(2)
            }}
            className={clsx(
              'flex cursor-pointer items-center justify-center rounded-2xl border p-6 transition-colors',
              activeStep === 2
                ? isDark
                  ? 'border-white/30 bg-[#141416]'
                  : 'border-slate-300 bg-white shadow-sm'
                : isDark
                  ? 'border-white/[0.08] bg-[#0e0e10] hover:border-white/[0.16]'
                  : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300'
            )}
          >
            <div
              className={clsx(
                'w-full rounded-xl border p-4',
                isDark ? 'border-white/[0.08] bg-[#18181b]' : 'border-slate-200 bg-white'
              )}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={isDark ? 'text-[#a1a1aa]' : 'text-slate-500'}>
                  WAL Checkpoint
                </span>
                <span className={clsx('text-[11px] font-medium', isDark ? 'text-white/80' : 'text-slate-700')}>
                  Durable
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[15px] font-medium tracking-tight">TimescaleDB synced</span>
                <div className="flex -space-x-1.5">
                  {CRYPTO_COINS.slice(0, 3).map((c) => (
                    <span
                      key={c.symbol}
                      className="flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-[#18181b]"
                    >
                      <CoinGlyph symbol={c.symbol} className="h-5 w-5" />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Open Borderless Explanations (No card box around paragraphs) */}
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {WORKFLOW_STEPS.map((step, idx) => {
            const isActive = activeStep === idx
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(idx)}
                className="text-left transition-opacity"
              >
                <h3
                  className={clsx(
                    'text-[15px] font-medium tracking-tight',
                    isActive
                      ? isDark
                        ? 'text-white'
                        : 'text-slate-950'
                      : isDark
                        ? 'text-[#a1a1aa]'
                        : 'text-slate-600'
                  )}
                >
                  {step.title}
                </h3>
                <p
                  className={clsx(
                    'mt-2 text-[14px] leading-[1.6]',
                    isActive
                      ? isDark
                        ? 'text-[#d4d4d8]'
                        : 'text-slate-700'
                      : isDark
                        ? 'text-[#71717a]'
                        : 'text-slate-500'
                  )}
                >
                  {step.description}
                </p>
              </button>
            )
          })}
        </div>
      </motion.section>

      {/* Section 2: 6-Card Apple-Style Feature Bento Grid */}
      <motion.section
        {...UNIFORM_REVEAL}
        className={clsx(
          'border-t py-24',
          isDark ? 'border-white/[0.08] bg-[#0a0a0c]' : 'border-slate-100 bg-slate-50/50'
        )}
      >
        <div className="mx-auto max-w-5xl px-6">
          <div className="mx-auto max-w-xl text-center">
            <h2
              className={clsx(
                'text-3xl font-medium tracking-[-0.03em] sm:text-4xl',
                isDark ? 'text-[#ededed]' : 'text-slate-950'
              )}
            >
              Engineered for high-frequency order books
            </h2>
            <p className={clsx('mt-3 text-sm', isDark ? 'text-[#929296]' : 'text-slate-500')}>
              Deterministic by default. Built for live depth and zero-loss recovery.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Bento 1: Quick Order */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={APPLE_SPRING}
              className={clsx(
                'flex flex-col justify-between rounded-2xl border p-6',
                isDark ? 'border-white/[0.08] bg-[#111113]' : 'border-slate-200/70 bg-[#f3f4f6]'
              )}
            >
              <div className="flex h-32 items-center justify-center gap-2">
                {['⌘', '⇧', 'B'].map((keycap) => (
                  <span
                    key={keycap}
                    className={clsx(
                      'flex h-11 w-11 items-center justify-center rounded-xl border font-mono text-sm font-medium',
                      isDark
                        ? 'border-white/[0.1] bg-[#18181b] text-[#ededed]'
                        : 'border-slate-200 bg-white text-slate-900'
                    )}
                  >
                    {keycap}
                  </span>
                ))}
              </div>
              <div>
                <h3 className="text-sm font-semibold">Quick Order</h3>
                <p className={clsx('mt-1 text-xs leading-relaxed', isDark ? 'text-[#929296]' : 'text-slate-500')}>
                  Place limit or market orders without leaving your keyboard.
                </p>
              </div>
            </motion.div>

            {/* Bento 2: Order Book First */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={APPLE_SPRING}
              className={clsx(
                'flex flex-col justify-between rounded-2xl border p-6',
                isDark ? 'border-white/[0.08] bg-[#111113]' : 'border-slate-200/70 bg-[#f3f4f6]'
              )}
            >
              <div className="flex h-32 items-center justify-center">
                <div
                  className={clsx(
                    'w-full max-w-[230px] rounded-xl border p-3.5',
                    isDark ? 'border-white/[0.1] bg-[#18181b]' : 'border-slate-200 bg-white'
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-medium text-[#4cc38a]">BUY LIMIT</span>
                    <span className={isDark ? 'text-[#71717a]' : 'text-slate-400'}>FIFO</span>
                  </div>
                  <div className="mt-1.5 text-xs font-medium tabular-nums">
                    BTC-USDC · $94,280.50
                  </div>
                  <div className={clsx('mt-2 h-1.5 w-3/4 rounded-full', isDark ? 'bg-white/[0.08]' : 'bg-slate-100')} />
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Order Book First</h3>
                <p className={clsx('mt-1 text-xs leading-relaxed', isDark ? 'text-[#929296]' : 'text-slate-500')}>
                  Price-time priority matching with real-time bid/ask spread.
                </p>
              </div>
            </motion.div>

            {/* Bento 3: Spot Pairs */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={APPLE_SPRING}
              className={clsx(
                'flex flex-col justify-between rounded-2xl border p-6',
                isDark ? 'border-white/[0.08] bg-[#111113]' : 'border-slate-200/70 bg-[#f3f4f6]'
              )}
            >
              <div className="flex h-32 flex-wrap content-center items-center justify-center gap-2">
                {CRYPTO_COINS.slice(0, 4).map((coin) => (
                  <span
                    key={coin.symbol}
                    className={clsx(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium',
                      isDark
                        ? 'border-white/[0.1] bg-[#18181b] text-[#ededed]'
                        : 'border-slate-200 bg-white text-slate-700'
                    )}
                  >
                    <CoinGlyph symbol={coin.symbol} className="h-3.5 w-3.5" />
                    {coin.symbol}
                  </span>
                ))}
              </div>
              <div>
                <h3 className="text-sm font-semibold">Multi-Asset Pairs</h3>
                <p className={clsx('mt-1 text-xs leading-relaxed', isDark ? 'text-[#929296]' : 'text-slate-500')}>
                  Trade major assets across isolated, deterministic order books.
                </p>
              </div>
            </motion.div>

            {/* Bento 4: Depth & Candles */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={APPLE_SPRING}
              className={clsx(
                'flex flex-col justify-between rounded-2xl border p-6',
                isDark ? 'border-white/[0.08] bg-[#111113]' : 'border-slate-200/70 bg-[#f3f4f6]'
              )}
            >
              <div className="flex h-32 items-center justify-center">
                <div className="grid w-full max-w-[230px] grid-cols-3 gap-2">
                  <div
                    className={clsx(
                      'col-span-2 flex h-20 items-end gap-1.5 rounded-xl border p-3',
                      isDark ? 'border-white/[0.1] bg-[#18181b]' : 'border-slate-200 bg-white'
                    )}
                  >
                    {[35, 55, 42, 78, 62, 90].map((h, i) => (
                      <div
                        key={i}
                        className={clsx('flex-1 rounded-sm', isDark ? 'bg-white/75' : 'bg-slate-800')}
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-col gap-2">
                    <div
                      className={clsx(
                        'flex flex-1 items-center justify-center rounded-xl border',
                        isDark ? 'border-white/[0.1] bg-[#18181b]' : 'border-slate-200 bg-white'
                      )}
                    >
                      <BarChart3 className="h-4 w-4 text-[#4cc38a]" />
                    </div>
                    <div
                      className={clsx(
                        'flex flex-1 items-center justify-center rounded-xl border',
                        isDark ? 'border-white/[0.1] bg-[#18181b]' : 'border-slate-200 bg-white'
                      )}
                    >
                      <Zap className="h-4 w-4 text-[#ededed]" />
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Visual Depth &amp; Candles</h3>
                <p className={clsx('mt-1 text-xs leading-relaxed', isDark ? 'text-[#929296]' : 'text-slate-500')}>
                  Aggregated TimescaleDB candlesticks and live market depth.
                </p>
              </div>
            </motion.div>

            {/* Bento 5: From Any Client */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={APPLE_SPRING}
              className={clsx(
                'flex flex-col justify-between rounded-2xl border p-6',
                isDark ? 'border-white/[0.08] bg-[#111113]' : 'border-slate-200/70 bg-[#f3f4f6]'
              )}
            >
              <div className="flex h-32 items-center justify-center gap-2.5">
                {[
                  { label: 'Web UI', icon: Globe },
                  { label: 'REST', icon: Layers },
                  { label: 'WS Feed', icon: ShieldCheck }
                ].map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      className={clsx(
                        'flex h-16 w-16 flex-col items-center justify-center gap-1 rounded-xl border',
                        isDark ? 'border-white/[0.1] bg-[#18181b]' : 'border-slate-200 bg-white'
                      )}
                    >
                      <Icon className="h-4 w-4 text-[#a1a1aa]" />
                      <span className="font-mono text-[10px] font-medium">{item.label}</span>
                    </div>
                  )
                })}
              </div>
              <div>
                <h3 className="text-sm font-semibold">From Any Client</h3>
                <p className={clsx('mt-1 text-xs leading-relaxed', isDark ? 'text-[#929296]' : 'text-slate-500')}>
                  Trade from the React terminal, market-maker bots, or REST/WS APIs.
                </p>
              </div>
            </motion.div>

            {/* Bento 6: Instant Search */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={APPLE_SPRING}
              className={clsx(
                'flex flex-col justify-between rounded-2xl border p-6',
                isDark ? 'border-white/[0.08] bg-[#111113]' : 'border-slate-200/70 bg-[#f3f4f6]'
              )}
            >
              <div className="flex h-32 items-center justify-center">
                <div
                  className={clsx(
                    'w-full max-w-[230px] rounded-xl border p-3',
                    isDark ? 'border-white/[0.1] bg-[#18181b]' : 'border-slate-200 bg-white'
                  )}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium">
                      <CoinGlyph symbol={selectedCoin.symbol} className="h-4 w-4" />
                      {selectedCoin.pair}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                      <Command className="h-2.5 w-2.5" />K
                    </span>
                  </div>
                  <div
                    className={clsx(
                      'mt-2 flex items-center gap-1.5 font-mono text-[10px]',
                      isDark ? 'text-[#929296]' : 'text-slate-500'
                    )}
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>Instant order book lookup</span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Instant Market Lookup</h3>
                <p className={clsx('mt-1 text-xs leading-relaxed', isDark ? 'text-[#929296]' : 'text-slate-500')}>
                  Jump to any pair, open order, or balance sheet in milliseconds.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.section>
    </div>
  )
}
