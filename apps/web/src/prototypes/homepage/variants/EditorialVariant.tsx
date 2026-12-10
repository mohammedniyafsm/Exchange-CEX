import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
import clsx from 'clsx'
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

const EASE_OUT = [0.23, 1, 0.32, 1] as const

export function EditorialVariant() {
  const [selectedStep, setSelectedStep] = useState(0)
  const currentStage = ARCHITECTURE_STAGES[selectedStep]

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-950 font-sans antialiased">
      {/* Live Market Ticker Strip */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between overflow-x-auto px-6 py-2.5 text-xs">
          <div className="flex items-center gap-6">
            {MARKET_PAIRS.map((pair) => (
              <Link
                key={pair.symbol}
                to={`/trade/${pair.symbol}`}
                className="flex items-center gap-2 whitespace-nowrap font-mono text-slate-700 hover:text-slate-950"
              >
                <span className="font-semibold">{pair.symbol}</span>
                <span>${pair.price.toLocaleString()}</span>
                <span className={pair.change24h >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  {pair.change24h >= 0 ? '+' : ''}
                  {pair.change24h}%
                </span>
              </Link>
            ))}
          </div>
          <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
            WS · ws://localhost:8081
          </span>
        </div>
      </div>

      {/* Editorial Header */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="text-base font-semibold tracking-tight text-slate-950">
          CryptoLattice
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
          <Link to="/markets" className="hover:text-slate-950">
            Markets
          </Link>
          <a href="#lifecycle" className="hover:text-slate-950">
            Order Lifecycle
          </a>
          <a href="#glossary" className="hover:text-slate-950">
            Glossary
          </a>
        </nav>

        <Link
          to="/trade"
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-transform active:scale-[0.97] hover:bg-slate-800"
        >
          Launch Exchange
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </header>

      {/* Editorial Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-12 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="grid gap-10 border-b border-slate-200 pb-16 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-8">
            <p className="font-mono text-xs uppercase tracking-widest text-slate-500">
              Distributed Centralised Exchange
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-6xl sm:leading-[1.04]">
              Institutional order matching, engineered for clarity.
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="text-sm leading-relaxed text-slate-600">
              Built as a TypeScript monorepo separating API ingress, deterministic FIFO matching
              with Write-Ahead Logging, WebSocket fanout, and asynchronous PostgreSQL persistence.
            </p>
            <div className="mt-6 flex items-center gap-4">
              <Link
                to="/trade"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition-transform active:scale-[0.97] hover:bg-slate-800"
              >
                Start Trading
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link to="/markets" className="text-sm font-medium text-slate-700 hover:text-slate-950">
                View Markets
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Skydive-inspired Orbit Hub + Electric Pulse Sub-Charts */}
        <div className="-mx-6">
          <ExchangeOrbitAndPulse theme="light" ctaHref="#lifecycle" />
          <TradingShowcaseSections theme="light" />
        </div>

        {/* Interactive Order Lifecycle Stepper */}
        <div id="lifecycle" className="mt-16 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-wider text-slate-500">
              Order Lifecycle
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              From REST request to durable settlement
            </h2>
            <div className="mt-6 space-y-2">
              {ARCHITECTURE_STAGES.map((stage, idx) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setSelectedStep(idx)}
                  className={clsx(
                    'flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors',
                    selectedStep === idx
                      ? 'border-slate-950 bg-white shadow-sm'
                      : 'border-transparent hover:bg-slate-100'
                  )}
                >
                  <div>
                    <div className="font-mono text-[11px] text-slate-400">
                      0{idx + 1} · {stage.appPath}
                    </div>
                    <div className="text-sm font-semibold text-slate-950">{stage.service}</div>
                  </div>
                  <ChevronRight
                    className={clsx(
                      'h-4 w-4 transition-transform',
                      selectedStep === idx ? 'translate-x-0.5 text-slate-950' : 'text-slate-400'
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <span className="font-mono text-xs font-medium text-slate-500">
                    {currentStage.appPath}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] font-medium text-slate-700">
                    {currentStage.role}
                  </span>
                </div>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight text-slate-950">
                  {currentStage.service}
                </h3>
                <p className="mt-2 font-mono text-xs text-slate-500">{currentStage.tech}</p>
                <p className="mt-4 text-base leading-relaxed text-slate-600">
                  {currentStage.detail}
                </p>
              </div>

              <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
                {RELIABILITY_PILLARS.map((pillar) => (
                  <div key={pillar.title}>
                    <div className="text-xs font-semibold text-slate-900">{pillar.title}</div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Trading Glossary */}
        <div id="glossary" className="mt-20 border-t border-slate-200 pt-14 pb-16">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-wider text-slate-500">
                Reference
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                Core Trading & Finance Glossary
              </h2>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-8">
              {TRADING_GLOSSARY.map((item) => (
                <div key={item.term} className="border-t border-slate-200 pt-4">
                  <h3 className="text-sm font-semibold text-slate-950">{item.term}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.definition}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <MarketAndFaqSections theme="light" />

      <FooterWithCtaCard theme="light" />
    </div>
  )
}
