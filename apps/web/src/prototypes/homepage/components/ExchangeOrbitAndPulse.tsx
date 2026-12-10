import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import clsx from 'clsx'
import { CoinGlyph } from './CryptoCoinIcons'
import { CryptoLatticeMark } from '../../../components/ui/CryptoLatticeLogo'

const EASE_OUT = [0.23, 1, 0.32, 1] as const
const APPLE_SPRING = { type: 'spring', bounce: 0, duration: 0.4 } as const

const UNIFORM_REVEAL = {
  initial: { opacity: 0.94, y: 10 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.42, ease: EASE_OUT }
} as const

interface NetworkNode {
  id: string
  symbol: string
  name: string
  angleDeg: number
  metric: string
}

const SVG_W = 820
const SVG_H = 500
const HUB_X = 760
const HUB_Y = 250
const ARC_RX = 370
const ARC_RY = ARC_RX * 0.58

const NETWORK_NODES: NetworkNode[] = [
  { id: 'eth', symbol: 'ETH', name: 'Ethereum', angleDeg: 106, metric: 'ETH-USDC · $3,412.20' },
  { id: 'sol', symbol: 'SOL', name: 'Solana', angleDeg: 135, metric: 'SOL-USDC · $214.85' },
  { id: 'btc', symbol: 'BTC', name: 'Bitcoin', angleDeg: 165, metric: 'BTC-USDC · $94,280.50' },
  { id: 'bnb', symbol: 'BNB', name: 'BNB Chain', angleDeg: 195, metric: 'BNB-USDC · $642.10' },
  { id: 'avax', symbol: 'AVAX', name: 'Avalanche', angleDeg: 225, metric: 'AVAX-USDC · $42.80' },
  { id: 'usdc', symbol: 'USDC', name: 'USD Coin', angleDeg: 254, metric: 'USDC Settlement · 0.38ms' }
]

function getNodePos(angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  return {
    x: HUB_X + ARC_RX * Math.cos(rad),
    y: HUB_Y + ARC_RY * Math.sin(rad)
  }
}

interface Props {
  theme?: 'light' | 'dark'
  ctaHref?: string
}

export function ExchangeOrbitAndPulse({ theme = 'light', ctaHref = '#architecture' }: Props) {
  const [activeIdx, setActiveIdx] = useState(0)

  useEffect(() => {
    const nodeTimer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % NETWORK_NODES.length)
    }, 2800)
    return () => {
      window.clearInterval(nodeTimer)
    }
  }, [])

  const isDark = theme === 'dark'
  const activeNode = NETWORK_NODES[activeIdx]

  return (
    <motion.section
      {...UNIFORM_REVEAL}
      className={clsx(
        'relative overflow-hidden border-b py-24',
        isDark
          ? 'border-[#24282e] bg-[#08090b] text-[#f5f5f5]'
          : 'border-black/[0.06] bg-white text-[#1d1d1f]'
      )}
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Clean 2-Column Split: Left Copy (4 cols), Right Wide Left-Facing Radar (8 cols) */}
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-3xl font-medium tracking-[-0.03em] leading-[1.12] sm:text-[38px]">
              <span className={isDark ? 'text-white' : 'text-[#1d1d1f]'}>
                The network of markets.
              </span>
              <br />
              <span className={isDark ? 'text-[#8b929c]' : 'text-[#6e6e73]'}>
                CryptoLattice unifies everything.
              </span>
            </h2>

            <p
              className={clsx(
                'mt-5 max-w-sm text-[14px] leading-[1.6]',
                isDark ? 'text-[#8b929c]' : 'text-[#6e6e73]'
              )}
            >
              No single order book caps your fill. CryptoLattice matches across resting liquidity,
              streams real-time depth over WebSockets, and routes every state change through WAL.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={ctaHref}
                className={clsx(
                  'inline-flex h-9 items-center rounded-lg px-4 text-xs font-medium transition-transform active:scale-[0.97]',
                  isDark
                    ? 'bg-[#1a1e28] text-white hover:bg-[#232836]'
                    : 'bg-[#e5e7eb] text-[#1d1d1f] hover:bg-[#d1d5db]'
                )}
              >
                Read the docs
              </a>
              <span
                className={clsx(
                  'rounded-full border px-3 py-1 font-mono text-[11px]',
                  isDark
                    ? 'border-white/[0.12] bg-[#141416] text-[#e5e7eb]'
                    : 'border-black/[0.08] bg-[#fbfbfd] text-[#1d1d1f]'
                )}
              >
                {activeNode.metric}
              </span>
            </div>
          </div>

          {/* Right Wide Left-Facing Radar Stage */}
          <div className="lg:col-span-8">
            <div className="relative ml-auto w-full aspect-[820/500]">
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
                aria-label="CryptoLattice unified market routing diagram"
              >
                {/* Full Concentric Orbit Ellipses (tokens sit on the second-to-last ring: rx=370) */}
                {[225, 370, 495].map((rx) => (
                  <ellipse
                    key={rx}
                    cx={HUB_X}
                    cy={HUB_Y}
                    rx={rx}
                    ry={rx * 0.58}
                    fill="none"
                    stroke={
                      rx === 370
                        ? isDark
                          ? 'rgba(255,255,255,0.24)'
                          : 'rgba(15,23,42,0.18)'
                        : isDark
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(15,23,42,0.10)'
                    }
                    strokeWidth={rx === 370 ? '1.35' : '1.1'}
                  />
                ))}

                {/* Full-Sweep Radial Spokes */}
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
                  const rad = (deg * Math.PI) / 180
                  return (
                    <line
                      key={deg}
                      x1={HUB_X}
                      y1={HUB_Y}
                      x2={HUB_X + Math.cos(rad) * 500}
                      y2={HUB_Y + Math.sin(rad) * 290}
                      stroke={isDark ? 'rgba(255,255,255,0.11)' : 'rgba(15,23,42,0.08)'}
                      strokeWidth="1"
                    />
                  )
                })}

                {/* Spoke Lines & Active Silver-White Beam */}
                {NETWORK_NODES.map((node, idx) => {
                  const isActive = idx === activeIdx
                  const pos = getNodePos(node.angleDeg)
                  return (
                    <g key={node.id}>
                      <line
                        x1={HUB_X}
                        y1={HUB_Y}
                        x2={pos.x}
                        y2={pos.y}
                        stroke={
                          isActive
                            ? isDark
                              ? 'rgba(255,255,255,0.65)'
                              : 'rgba(15,23,42,0.5)'
                            : isDark
                              ? 'rgba(255,255,255,0.15)'
                              : 'rgba(15,23,42,0.1)'
                        }
                        strokeWidth={isActive ? 1.5 : 1}
                      />
                      {isActive && (
                        <motion.line
                          key={`beam-${node.id}`}
                          x1={HUB_X}
                          y1={HUB_Y}
                          x2={pos.x}
                          y2={pos.y}
                          stroke={isDark ? '#ffffff' : '#1d1d1f'}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          initial={{ pathLength: 0.24, pathOffset: 0 }}
                          animate={{ pathOffset: [0, 0.76] }}
                          transition={{ duration: 1.05, repeat: Infinity, ease: 'linear' }}
                        />
                      )}
                    </g>
                  )
                })}
              </svg>

              {/* Highlighted Central CryptoLattice Hub on Far Right (z-30) */}
              <div
                style={{
                  left: `${(HUB_X / SVG_W) * 100}%`,
                  top: `${(HUB_Y / SVG_H) * 100}%`
                }}
                className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
              >
                <div
                  className={clsx(
                    'flex h-14 w-14 items-center justify-center rounded-2xl border p-2.5 transition-shadow',
                    isDark
                      ? 'border-white/40 bg-[#18181b] shadow-[0_0_28px_rgba(255,255,255,0.14),0_12px_28px_rgba(0,0,0,0.6)]'
                      : 'border-black/20 bg-white shadow-[0_12px_28px_rgba(0,0,0,0.12)]'
                  )}
                >
                  <CryptoLatticeMark className="h-8 w-8" theme={isDark ? 'dark' : 'light'} />
                </div>
              </div>

              {/* 5 Spaced Token Cards on the Second-to-Last Ring + Top-Aligned Name Labels (z-20) */}
              {NETWORK_NODES.map((node, idx) => {
                const isActive = idx === activeIdx
                const pos = getNodePos(node.angleDeg)
                return (
                  <div
                    key={node.id}
                    style={{
                      left: `${(pos.x / SVG_W) * 100}%`,
                      top: `${(pos.y / SVG_H) * 100}%`
                    }}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                  >
                    {isActive && (
                      <div className="pointer-events-none absolute right-0 bottom-full left-0 mb-2.5 flex justify-center whitespace-nowrap">
                        <motion.span
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={APPLE_SPRING}
                          className={clsx(
                            'inline-block rounded-full px-3 py-1 text-xs font-medium shadow-md ring-1',
                            isDark
                              ? 'bg-[#1c1c1f] text-white ring-white/20'
                              : 'bg-white text-[#1d1d1f] ring-black/[0.1]'
                          )}
                        >
                          {node.name}
                        </motion.span>
                      </div>
                    )}

                    <motion.button
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      onMouseEnter={() => setActiveIdx(idx)}
                      animate={{
                        scale: isActive ? 1.12 : 1,
                        x: isActive ? -2 : 0
                      }}
                      transition={APPLE_SPRING}
                      aria-label={node.name}
                      className={clsx(
                        'flex h-12 w-12 items-center justify-center rounded-xl border transition-colors',
                        isDark
                          ? isActive
                            ? 'border-white/75 bg-[#1c1c1f] shadow-[0_12px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.22)]'
                            : 'border-white/15 bg-[#111113] shadow-[0_10px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] hover:border-white/30'
                          : isActive
                            ? 'border-slate-900 bg-white shadow-md'
                            : 'border-black/[0.08] bg-white shadow-sm hover:border-black/20'
                      )}
                    >
                      <CoinGlyph symbol={node.symbol} className="h-7 w-7" />
                    </motion.button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
