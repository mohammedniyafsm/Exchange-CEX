import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Activity,
  BarChart2,
  Cpu,
  Database,
  Lock,
  Radio,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Zap
} from 'lucide-react'
import clsx from 'clsx'
import { CryptoLatticeLogo, CryptoLatticeMark } from '../../../components/ui/CryptoLatticeLogo'

const APPLE_SPRING = { type: 'spring', bounce: 0, duration: 0.5 } as const

const FLOATING_TRADING_ICONS = [
  { Icon: TrendingUp, x: -115, y: -68, size: 'h-9 w-9', delay: 0.04 },
  { Icon: ShieldCheck, x: 0, y: -96, size: 'h-10 w-10', delay: 0.08 },
  { Icon: Zap, x: 112, y: -64, size: 'h-9 w-9', delay: 0.12 },
  { Icon: Cpu, x: -135, y: 12, size: 'h-10 w-10', delay: 0.16 },
  { Icon: Database, x: 132, y: 16, size: 'h-9 w-9', delay: 0.2 },
  { Icon: Radio, x: -95, y: 84, size: 'h-9 w-9', delay: 0.24 },
  { Icon: Wallet, x: 18, y: 98, size: 'h-10 w-10', delay: 0.28 },
  { Icon: BarChart2, x: 110, y: 78, size: 'h-9 w-9', delay: 0.32 },
  { Icon: Lock, x: -58, y: -42, size: 'h-7 w-7', delay: 0.1 },
  { Icon: Activity, x: 64, y: -34, size: 'h-7 w-7', delay: 0.18 }
]

interface Props {
  theme?: 'light' | 'dark'
}

export function FooterWithCtaCard({ theme = 'light' }: Props) {
  const isDark = theme === 'dark'

  return (
    <footer
      className={clsx(
        'relative overflow-hidden pt-12',
        isDark ? 'bg-[#08090b] text-[#f5f5f5]' : 'bg-white text-slate-900'
      )}
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Pixel-accurate Pikaicons-inspired CTA Card with our Horizon Midnight-Cobalt Theme */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={APPLE_SPRING}
          className="relative overflow-hidden rounded-[28px] p-8 sm:p-12 lg:p-14"
          style={{
            background:
              'linear-gradient(135deg, #020817 0%, #05163a 42%, #0044cc 82%, #1d4ed8 100%)',
            boxShadow: '0 24px 60px -15px rgba(2, 8, 23, 0.35)'
          }}
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Left Copy & Two Pill CTAs */}
            <div className="relative z-10 lg:col-span-6">
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl sm:leading-[1.06]">
                Kickstart your
                <br />
                trades with
                <br />
                CryptoLattice
              </h2>

              <div className="mt-8 flex max-w-sm flex-col gap-3">
                <Link
                  to="/trade"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-slate-950 transition-transform active:scale-[0.97] hover:bg-blue-50"
                >
                  Open Trading Terminal
                </Link>
                <Link
                  to="/markets"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-white/25 bg-white/5 px-6 text-sm font-medium text-white/90 backdrop-blur-sm transition-colors active:scale-[0.97] hover:bg-white/15"
                >
                  Explore live order books
                </Link>
              </div>
            </div>

            {/* Right Radial Constellation of Crypto & Trading Icons */}
            <div className="relative flex h-[240px] items-center justify-center lg:col-span-6">
              {/* Central White Emblem */}
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={APPLE_SPRING}
                className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full bg-white text-slate-950 shadow-[0_16px_40px_rgba(0,0,0,0.28)]"
              >
                <CryptoLatticeMark className="h-12 w-12" theme="light" />
              </motion.div>

              {/* Floating Trading Icons */}
              {FLOATING_TRADING_ICONS.map(({ Icon, x, y, size, delay }, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.85, x: x * 0.7, y: y * 0.7 }}
                  whileInView={{ opacity: 1, scale: 1, x, y }}
                  whileHover={{ scale: 1.12 }}
                  viewport={{ once: true }}
                  transition={{ ...APPLE_SPRING, delay }}
                  className={clsx(
                    'absolute flex items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white backdrop-blur-sm',
                    size
                  )}
                >
                  <Icon className="h-4 w-4" />
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* 4-Column Footer Navigation */}
        <div className="mt-16 grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex items-center">
              <CryptoLatticeLogo theme={isDark ? 'dark' : 'light'} />
            </Link>
            <p
              className={clsx(
                'mt-3 max-w-xs text-xs leading-relaxed',
                isDark ? 'text-[#8b929c]' : 'text-slate-500'
              )}
            >
              Distributed centralised cryptocurrency exchange powered by Redis Streams,
              single-threaded FIFO matching, WAL recovery, and TimescaleDB.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-8 text-xs lg:col-span-7">
            <div>
              <div className={clsx('font-medium', isDark ? 'text-[#5f6670]' : 'text-slate-400')}>
                Markets
              </div>
              <ul className="mt-3 space-y-2.5">
                <li>
                  <Link to="/trade/BTC-USDC" className="hover:text-blue-500">
                    BTC-USDC
                  </Link>
                </li>
                <li>
                  <Link to="/trade/ETH-USDC" className="hover:text-blue-500">
                    ETH-USDC
                  </Link>
                </li>
                <li>
                  <Link to="/trade/SOL-USDC" className="hover:text-blue-500">
                    SOL-USDC
                  </Link>
                </li>
                <li>
                  <Link to="/markets" className="hover:text-blue-500">
                    All Markets
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <div className={clsx('font-medium', isDark ? 'text-[#5f6670]' : 'text-slate-400')}>
                Platform
              </div>
              <ul className="mt-3 space-y-2.5">
                <li>
                  <Link to="/trade" className="hover:text-blue-500">
                    Trading Terminal
                  </Link>
                </li>
                <li>
                  <Link to="/orders" className="hover:text-blue-500">
                    Order History
                  </Link>
                </li>
                <li>
                  <Link to="/portfolio" className="hover:text-blue-500">
                    Portfolio
                  </Link>
                </li>
                <li>
                  <Link to="/wallet" className="hover:text-blue-500">
                    Wallet Ledger
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <div className={clsx('font-medium', isDark ? 'text-[#5f6670]' : 'text-slate-400')}>
                Architecture
              </div>
              <ul className="mt-3 space-y-2.5">
                <li>
                  <a href="#architecture" className="hover:text-blue-500">
                    API Gateway
                  </a>
                </li>
                <li>
                  <a href="#architecture" className="hover:text-blue-500">
                    Matching Engine
                  </a>
                </li>
                <li>
                  <a href="#reliability" className="hover:text-blue-500">
                    WAL Recovery
                  </a>
                </li>
                <li>
                  <a href="#glossary" className="hover:text-blue-500">
                    Trading Glossary
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div
          className={clsx(
            'flex flex-col items-center justify-between gap-4 border-t py-6 text-xs sm:flex-row',
            isDark ? 'border-[#24282e] text-[#5f6670]' : 'border-slate-100 text-slate-400'
          )}
        >
          <span>© 2026 CryptoLattice. Deterministic matching &amp; durable settlement.</span>
          <div className="flex items-center gap-4 font-mono">
            <span>REST :3001</span>
            <span>WS :8081</span>
          </div>
        </div>
      </div>

      {/* Giant Faded Watermark Text at the Bottom with Subtle Reveal Animation */}
      <div className="pointer-events-none select-none overflow-hidden pt-2">
        <motion.div
          initial={{ opacity: 0.03, y: 14 }}
          whileInView={{ opacity: [0.04, 0.1, 0.05], y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{
            y: APPLE_SPRING,
            opacity: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
          }}
          className={clsx(
            'text-center font-sans text-[15vw] font-bold leading-[0.82] tracking-[-0.04em]',
            isDark ? 'text-white' : 'text-slate-950'
          )}
        >
          CryptoLattice
        </motion.div>
      </div>
    </footer>
  )
}
