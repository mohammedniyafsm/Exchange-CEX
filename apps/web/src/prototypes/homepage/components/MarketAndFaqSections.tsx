import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Plus } from 'lucide-react'
import clsx from 'clsx'
import { CRYPTO_COINS, CoinGlyph } from './CryptoCoinIcons'

const APPLE_SPRING = { type: 'spring', bounce: 0, duration: 0.38 } as const
const UNIFORM_REVEAL = {
  initial: { opacity: 0.94, y: 10 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.42, ease: [0.23, 1, 0.32, 1] as const }
} as const

const FAQS = [
  {
    q: 'Is CryptoLattice safe and crash-recoverable?',
    a: 'Yes. Every state-mutating command (CREATE_ORDER, CANCEL_ORDER, DEPOSIT, WITHDRAW) is assigned a monotonic sequence ID and fsynced to wal.jsonl before mutating in-memory state. On restart, the engine loads snapshot.json and replays any newer WAL entries without duplicating fills or Pub/Sub events.'
  },
  {
    q: 'How does the FIFO matching engine work?',
    a: 'The matching engine runs single-threaded in memory with price-time (FIFO) priority. Resting BUY bids are ordered highest price first, and resting SELL asks lowest price first. Incoming orders match against the best price level, lock and settle balances atomically, and refund unused funds.'
  },
  {
    q: 'Which trading pairs and order types are supported?',
    a: 'CryptoLattice supports spot pairs including BTC-USDC, ETH-USDC, SOL-USDC, and BNB-USDC with Limit and Market orders. Makers add liquidity by resting orders on the book; takers match immediately against resting orders.'
  },
  {
    q: 'How do WebSocket depth updates stay in sync?',
    a: 'After the matching engine commits a fill or resting order, it publishes market:depth and market:trades events over Redis Pub/Sub. apps/websocket fans those deltas out to connected clients in real time while apps/db-worker persists the canonical state to PostgreSQL and TimescaleDB.'
  }
]

interface Props {
  theme?: 'light' | 'dark'
}

export function MarketAndFaqSections({ theme = 'light' }: Props) {
  const isDark = theme === 'dark'

  // Family FAQ accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className={clsx(isDark ? 'bg-[#08090b] text-[#f5f5f5]' : 'bg-white text-slate-950')}>
      {/* 1. Supabase-inspired "Trade any asset" Grid with Real Vector Coin Icons */}
      <motion.section {...UNIFORM_REVEAL} className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">
              Trade major crypto assets
            </h2>
            <p className={clsx('mt-2 text-sm leading-relaxed', isDark ? 'text-[#8b929c]' : 'text-slate-500')}>
              Start with instant spot liquidity across Bitcoin, Ethereum, Solana, and stablecoin
              order books in seconds.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-8">
            {CRYPTO_COINS.map((coin) => (
              <Link
                key={coin.symbol}
                to={`/trade/${coin.pair}`}
                className={clsx(
                  'group flex items-center gap-3 rounded-xl border p-3 transition-all hover:-translate-y-0.5',
                  isDark
                    ? 'border-[#24282e] bg-[#0d0f12] hover:border-[#3a404a]'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm'
                )}
              >
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/5"
                  style={{ backgroundColor: coin.bgTint }}
                >
                  <CoinGlyph symbol={coin.symbol} className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium">{coin.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 3. Family-inspired Animated FAQ Accordion */}
      <motion.section
        id="faq"
        {...UNIFORM_REVEAL}
        className={clsx(
          'border-t py-24',
          isDark ? 'border-[#24282e]' : 'border-slate-100'
        )}
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              Frequently Asked
              <br />
              Questions
            </h2>
          </div>

          <div className="lg:col-span-7">
            <div className={clsx('divide-y', isDark ? 'divide-[#24282e]' : 'divide-slate-200/80')}>
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx
                return (
                  <div key={item.q} className="py-5 first:pt-0">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-3.5 text-left"
                    >
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={APPLE_SPRING}
                        className="flex h-5 w-5 shrink-0 items-center justify-center text-orange-500"
                      >
                        <Plus className="h-4 w-4" />
                      </motion.span>
                      <span className="text-sm font-semibold sm:text-base">{item.q}</span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={APPLE_SPRING}
                          className="overflow-hidden"
                        >
                          <p
                            className={clsx(
                              'pt-3 pl-8 text-sm leading-relaxed',
                              isDark ? 'text-[#8b929c]' : 'text-slate-600'
                            )}
                          >
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>

            <Link
              to="/trade"
              className="mt-6 inline-flex items-center gap-1.5 pl-8 text-sm font-medium text-orange-500 hover:text-orange-600"
            >
              <span>See More FAQs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </motion.section>
    </div>
  )
}
