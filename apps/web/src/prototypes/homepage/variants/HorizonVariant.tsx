import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, ShieldCheck, Terminal, Zap } from 'lucide-react'
import clsx from 'clsx'
import { CryptoLatticeLogo } from '../../../components/ui/CryptoLatticeLogo'
import {
  ARCHITECTURE_STAGES,
  MARKET_PAIRS,
  RELIABILITY_PILLARS,
  TRADING_GLOSSARY
} from '../data/exchangeData'
import { ExchangeOrbitAndPulse } from '../components/ExchangeOrbitAndPulse'
import { TradingShowcaseSections } from '../components/TradingShowcaseSections'
import { MarketAndFaqSections } from '../components/MarketAndFaqSections'
import { FooterWithCtaCard } from '../components/FooterWithCtaCard'
import { CoinGlyph } from '../components/CryptoCoinIcons'

const EASE_OUT = [0.23, 1, 0.32, 1] as const
const HERO_MOTION = {
  initial: { opacity: 0.96, y: 10 },
  animate: { opacity: 1, y: 0 }
} as const
const SECTION_REVEAL = {
  initial: { opacity: 0.94, y: 10 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.42, ease: EASE_OUT }
} as const

export function HorizonVariant() {
  const navigate = useNavigate()
  const [selectedPair, setSelectedPair] = useState(MARKET_PAIRS[0].symbol)

  const activeMarket =
    MARKET_PAIRS.find((m) => m.symbol === selectedPair) ?? MARKET_PAIRS[0]

  const handleLaunch = () => {
    navigate(`/trade/${selectedPair}`)
  }

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f] font-sans antialiased">
      {/* Apple-style Frosted Navigation with Load Entrance */}
      <motion.header
        initial={{ opacity: 0.9, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT }}
        className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 text-[13px]">
          <Link to="/" className="transition-opacity hover:opacity-90">
            <CryptoLatticeLogo theme="light" markClassName="h-9 w-9" />
          </Link>

          <nav className="hidden items-center gap-7 text-[#6e6e73] md:flex">
            <Link to="/markets" className="transition-colors hover:text-[#1d1d1f]">
              Markets
            </Link>
            <a href="#architecture" className="transition-colors hover:text-[#1d1d1f]">
              Architecture
            </a>
            <a href="#reliability" className="transition-colors hover:text-[#1d1d1f]">
              Reliability
            </a>
            <a href="#glossary" className="transition-colors hover:text-[#1d1d1f]">
              Glossary
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/trade"
              className="text-[#6e6e73] transition-colors hover:text-[#1d1d1f]"
            >
              Sign in
            </Link>
            <Link
              to="/trade"
              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#1d1d1f] px-4 text-xs font-medium text-white transition-transform active:scale-[0.97] hover:bg-black"
            >
              Open Terminal
            </Link>
          </div>
        </div>
      </motion.header>

      {/* Apple-crafted Quiet Porcelain Hero */}
      <section className="border-b border-black/[0.06] bg-[#fbfbfd]">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-6 pt-20 pb-24 text-center sm:pt-28">
          <motion.p
            {...HERO_MOTION}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="font-mono text-xs font-medium tracking-wide text-[#6e6e73]"
          >
            DISTRIBUTED CENTRALISED EXCHANGE
          </motion.p>

          <motion.h1
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.04, ease: EASE_OUT }}
            className="mt-4 text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] text-[#1d1d1f] sm:text-[64px]"
          >
            Deterministic matching.
            <br />
            Built for real liquidity.
          </motion.h1>

          <motion.p
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
            className="mt-5 max-w-[540px] text-[17px] leading-[1.45] text-[#6e6e73] sm:text-[19px]"
          >
            Separates API ingress, single-threaded FIFO order matching with WAL recovery,
            and sub-second WebSocket market data into clean, resilient services.
          </motion.p>

          {/* Proper Apple Pill Buttons */}
          <motion.div
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              to="/trade"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0071e3] px-6 text-[15px] font-medium text-white transition-all active:scale-[0.97] hover:bg-[#0077ed]"
            >
              <span>Start Trading</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/markets"
              className="inline-flex h-11 items-center rounded-full border border-black/15 bg-white px-6 text-[15px] font-medium text-[#1d1d1f] transition-all active:scale-[0.97] hover:bg-[#f5f5f7]"
            >
              Explore Markets
            </Link>
          </motion.div>

          {/* One Quiet Focal Product Strip */}
          <motion.div
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.16, ease: EASE_OUT }}
            className="mt-14 w-full max-w-2xl rounded-2xl border border-black/[0.08] bg-white p-2 shadow-[0_12px_40px_rgba(0,0,0,0.05)]"
          >
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {MARKET_PAIRS.map((pair) => {
                const isSelected = selectedPair === pair.symbol
                return (
                  <button
                    key={pair.symbol}
                    type="button"
                    onClick={() => setSelectedPair(pair.symbol)}
                    className={clsx(
                      'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors active:scale-[0.98]',
                      isSelected ? 'bg-[#f5f5f7]' : 'hover:bg-[#fbfbfd]'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <CoinGlyph symbol={pair.base} className="h-6 w-6" />
                      <div>
                        <div className="text-xs font-semibold text-[#1d1d1f]">{pair.symbol}</div>
                        <div className="font-mono text-[11px] text-[#6e6e73]">
                          Vol {pair.volume24h}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-xs font-semibold text-[#1d1d1f]">
                        ${pair.price.toLocaleString()}
                      </div>
                      <div
                        className={clsx(
                          'text-[11px]',
                          pair.change24h >= 0 ? 'text-[#16a34a]' : 'text-[#dc2626]'
                        )}
                      >
                        {pair.change24h >= 0 ? '+' : ''}
                        {pair.change24h}%
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-black/[0.06] px-3 pt-2.5 pb-1 text-xs">
              <span className="font-mono text-[#6e6e73]">
                {activeMarket.symbol} · Spread {activeMarket.spread}
              </span>
              <button
                type="button"
                onClick={handleLaunch}
                className="inline-flex items-center gap-1 font-medium text-[#0071e3] transition-colors hover:text-[#0077ed]"
              >
                <span>Trade {activeMarket.base}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Skydive-inspired Orbit Hub + Electric Pulse Sub-Charts */}
      <ExchangeOrbitAndPulse theme="light" ctaHref="#architecture" />

      {/* 3-Step Trading Workflow + 6-Card Apple Bento Grid */}
      <TradingShowcaseSections theme="light" />

      {/* Stack / Trust Strip */}
      <section className="border-b border-slate-100 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 md:flex-row">
          <p className="text-xs font-medium text-slate-400">
            Powered by production-grade distributed primitives
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 font-mono text-xs font-semibold tracking-tight text-slate-500">
            <span>REDIS STREAMS</span>
            <span>EXPRESS 5</span>
            <span>WAL + SNAPSHOTS</span>
            <span>WEBSOCKETS</span>
            <span>TIMESCALEDB</span>
          </div>
        </div>
      </section>

      {/* Architecture Breakdown */}
      <motion.section id="architecture" {...SECTION_REVEAL} className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            System Architecture
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Four decoupled services, one deterministic ledger
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Every order moves through persistent Redis Streams and an append-only Write-Ahead Log
            before touching memory or disk.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ARCHITECTURE_STAGES.map((stage, i) => (
            <div
              key={stage.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 transition-colors hover:border-slate-300 hover:bg-white"
            >
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>0{i + 1}</span>
                <span>{stage.appPath}</span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-slate-900">{stage.service}</h3>
              <p className="mt-1 text-xs font-medium text-blue-600">{stage.role}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{stage.detail}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Reliability Pillars */}
      <motion.section id="reliability" {...SECTION_REVEAL} className="border-y border-slate-100 bg-slate-50/70 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            <span>Crash Recovery & Idempotency</span>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {RELIABILITY_PILLARS.map((pillar) => (
              <div key={pillar.title} className="rounded-2xl bg-white p-6 ring-1 ring-slate-200/80">
                <h3 className="text-base font-semibold text-slate-900">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Core Trading Glossary */}
      <motion.section id="glossary" {...SECTION_REVEAL} className="mx-auto max-w-6xl px-6 py-20 pb-32">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Trading & Finance Glossary
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              How the order book works
            </h2>
          </div>
          <Link
            to="/trade"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            <Terminal className="h-4 w-4" />
            Open live trading terminal
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {TRADING_GLOSSARY.map((item) => (
            <div key={item.term} className="rounded-xl border border-slate-200 p-5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">{item.term}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.definition}</p>
            </div>
          ))}
        </div>
      </motion.section>

      <MarketAndFaqSections theme="light" />

      <FooterWithCtaCard theme="light" />
    </div>
  )
}
