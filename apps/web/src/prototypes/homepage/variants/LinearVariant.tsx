import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, LogOut } from 'lucide-react'
import clsx from 'clsx'
import { CryptoLatticeLogo } from '../../../components/ui/CryptoLatticeLogo'
import { MARKET_PAIRS } from '../data/exchangeData'
import { ExchangeOrbitAndPulse } from '../components/ExchangeOrbitAndPulse'
import { TradingShowcaseSections } from '../components/TradingShowcaseSections'
import { MarketAndFaqSections } from '../components/MarketAndFaqSections'
import { FooterWithCtaCard } from '../components/FooterWithCtaCard'
import { CoinGlyph } from '../components/CryptoCoinIcons'
import { apiRequest, getAccessToken, setAccessToken } from '../../../services/http'

const EASE_OUT = [0.23, 1, 0.32, 1] as const
const HERO_MOTION = {
  initial: { opacity: 0.96, y: 10 },
  animate: { opacity: 1, y: 0 }
} as const

export function LinearVariant() {
  const [authUser, setAuthUser] = useState<{ id: string; email: string } | null>(null)

  useEffect(() => {
    const token = getAccessToken()
    if (!token) return
    let active = true
    apiRequest<{ user: { id: string; email: string } }>('/auth/me')
      .then(({ user }) => {
        if (active) setAuthUser(user)
      })
      .catch(() => {
        if (active) setAuthUser(null)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#08090b] text-[#f5f5f5] font-sans antialiased">
      {/* Apple-style Frosted Dark Navigation with Load Entrance */}
      <motion.header
        initial={{ opacity: 0.9, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT }}
        className="sticky top-0 z-40 border-b border-[#24282e] bg-[#08090b]/80 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 text-[13px]">
          <Link to="/" className="transition-opacity hover:opacity-90">
            <CryptoLatticeLogo theme="dark" markClassName="h-8 w-8" />
          </Link>

          <nav className="hidden items-center gap-7 text-[#8b929c] md:flex">
            <Link to="/markets" className="transition-colors hover:text-white">
              Markets
            </Link>
            <a href="#workflow" className="transition-colors hover:text-white">
              Workflow
            </a>
            <a href="#faq" className="transition-colors hover:text-white">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {authUser ? (
              <>
                <span className="hidden text-xs text-[#8b929c] sm:inline">{authUser.email}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAccessToken(null)
                    setAuthUser(null)
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#141416] px-3.5 text-xs font-medium text-[#ededed] transition-colors hover:border-white/25 hover:bg-[#1c1c1f]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/trade" className="text-[#8b929c] transition-colors hover:text-white">
                  Sign in
                </Link>
                <Link
                  to="/trade"
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-white px-4 text-xs font-medium text-[#08090b] transition-transform active:scale-[0.97] hover:bg-[#e5e7eb]"
                >
                  Open Terminal
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.header>

      {/* Horizon Centered Apple Hero in Linear Dark Theme (Centered X & Y) */}
      <section className="flex min-h-[calc(100vh-56px)] items-center justify-center border-b border-[#24282e] bg-[#08090b] px-6 py-12">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center">
          <motion.p
            {...HERO_MOTION}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="font-mono text-xs font-medium tracking-widest text-[#8b929c]"
          >
            DISTRIBUTED CENTRALISED EXCHANGE
          </motion.p>

          <motion.h1
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.04, ease: EASE_OUT }}
            className="mt-4 text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[64px]"
          >
            Deterministic matching.
            <br />
            Built for real liquidity.
          </motion.h1>

          <motion.p
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
            className="mt-5 max-w-[540px] text-[17px] leading-[1.45] text-[#8b929c] sm:text-[19px]"
          >
            Separates API ingress, single-threaded FIFO order matching with WAL recovery,
            and sub-second WebSocket market data into clean, resilient services.
          </motion.p>

          {/* Vercel / Linear Graphite Buttons */}
          <motion.div
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              to="/trade"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#fafafa] px-5 text-sm font-medium text-[#09090b] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-all active:scale-[0.97] hover:bg-white"
            >
              <span>Start Trading</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/markets"
              className="inline-flex h-10 items-center rounded-lg border border-white/[0.1] bg-[#141416] px-5 text-sm font-medium text-[#ededed] transition-all active:scale-[0.97] hover:border-white/[0.18] hover:bg-[#1c1c1f]"
            >
              Explore Markets
            </Link>
          </motion.div>

          {/* Compact Single-Line Live Market Pill (No bloated card) */}
          <motion.div
            {...HERO_MOTION}
            transition={{ duration: 0.45, delay: 0.16, ease: EASE_OUT }}
            className="mt-10 inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/[0.08] bg-[#111113] p-1.5"
          >
            {MARKET_PAIRS.map((pair) => (
              <Link
                key={pair.symbol}
                to={`/trade/${pair.symbol}`}
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs transition-colors hover:bg-[#1c1c1f]"
              >
                <CoinGlyph symbol={pair.base} className="h-4 w-4 shrink-0" />
                <span className="font-medium text-[#ededed]">{pair.base}</span>
                <span className="tabular-nums text-[#a1a1a6]">
                  ${pair.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span
                  className={clsx(
                    'tabular-nums font-medium',
                    pair.change24h >= 0 ? 'text-[#4cc38a]' : 'text-[#e5484d]'
                  )}
                >
                  {pair.change24h >= 0 ? '+' : ''}
                  {pair.change24h.toFixed(2)}%
                </span>
              </Link>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Skydive-inspired Orbit Hub + Electric Pulse Sub-Charts */}
      <ExchangeOrbitAndPulse theme="dark" ctaHref="#pipeline" />

      {/* 3-Step Trading Workflow + 6-Card Apple Bento Grid */}
      <TradingShowcaseSections theme="dark" />

      <MarketAndFaqSections theme="dark" />

      <FooterWithCtaCard theme="dark" />
    </div>
  )
}
