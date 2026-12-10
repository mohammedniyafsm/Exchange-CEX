import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Toaster, toast } from 'sonner'
import {
  CandlestickChart,
  ChevronDown,
  ClipboardList,
  Home,
  LockKeyhole,
  LogOut,
  Search,
  Settings2,
  SlidersHorizontal,
  WalletCards,
  X,
} from 'lucide-react'
import { AuthDialog } from '../components/auth/AuthDialog'
import { MarketChart, type MarketChartCandle } from '../components/trading/MarketChart'
import { CryptoLatticeLogo } from '../components/ui/CryptoLatticeLogo'
import { CoinGlyph } from '../prototypes/homepage/components/CryptoCoinIcons'
import { apiRequest, getAccessToken, marketSocketUrl, setAccessToken } from '../services/http'

type BookRow = { price: number; size: number; total: number }
type SidebarPanel = 'balances' | 'orders'
const format = (value: number, digits = 2) => value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const market = 'SOL_USDC'
const intervalMsMap = {
  '1m': 60_000,
  '5m': 300_000,
  '15m': 900_000,
  '1h': 3_600_000
} as const
type CandleInterval = keyof typeof intervalMsMap
type AuthUser = { id: string; email: string }
type ApiBalance = { asset: string; available: string; locked: string }
type OrderTradeFill = { id: string; tradeId: number; price: number; quantity: number; createdAt: string }
type ApiOrder = { id: string; market: string; side: 'BUY' | 'SELL'; price: number; quantity: number; filled: number; status: string; createdAt: string; trades?: OrderTradeFill[] }
type MarketTrade = { id: number; type: 'TRADE_UPDATE'; market: string; t: number; price: number; quantity: number; side?: 'BUY' | 'SELL' }
type DepthMessage = { type: 'DEPTH_UPDATE'; market: string; bids: { price: number; quantity: number }[]; asks: { price: number; quantity: number }[] }
type DepthResponse = { market: string; bids: { price: number; quantity: number }[]; asks: { price: number; quantity: number }[] }
type CandleResponse = { candles: MarketChartCandle[] }

function makeBookRows(rows: { price: number; quantity: number }[]): BookRow[] {
  let total = 0
  return rows.map(({ price, quantity }) => {
    total += quantity
    return { price, size: quantity, total }
  })
}

/** Generate a realistic baseline candle series ending cleanly at endBucket and converging to anchorPrice */
function buildTwoHourSeedCandles(
  interval: CandleInterval,
  anchorPrice: number,
  endBucket?: number,
  barCount = 80
): MarketChartCandle[] {
  const stepMs = intervalMsMap[interval]
  const count = Math.max(32, Math.min(120, barCount))
  const lastBucket = endBucket ?? Math.floor(Date.now() / stepMs) * stepMs
  const startBucket = lastBucket - (count - 1) * stepMs

  let seed = 1337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  const result: MarketChartCandle[] = []
  let price = anchorPrice * 0.94
  for (let i = 0; i < count; i += 1) {
    const regime = i < count * 0.35 ? 0.24 : i < count * 0.68 ? -0.14 : 0.2
    const move = (rand() - 0.48 + regime) * (anchorPrice * 0.011)
    const pullToAnchor = i > count - 14 ? (anchorPrice - price) * 0.3 : 0
    const open = Number(price.toFixed(2))
    const close = i === count - 1
      ? Number(anchorPrice.toFixed(2))
      : Number(Math.max(1, open + move + pullToAnchor).toFixed(2))
    const body = Math.abs(close - open)
    const wickUp = Number((rand() * (body * 0.55 + anchorPrice * 0.004)).toFixed(2))
    const wickDown = Number((rand() * (body * 0.55 + anchorPrice * 0.004)).toFixed(2))
    const high = Number((Math.max(open, close) + wickUp).toFixed(2))
    const low = Number(Math.max(0.5, Math.min(open, close) - wickDown).toFixed(2))
    const volume = Number((20 + body * 35 + rand() * 70).toFixed(2))
    result.push({ t: startBucket + i * stepMs, open, high, low, close, volume })
    price = close
  }
  return result
}

export default function TradingPage() {
  const [side, setSide] = useState<'Buy' | 'Sell'>('Buy')
  const [price, setPrice] = useState('')
  const [quantity, setQuantity] = useState('0')
  const [percent, setPercent] = useState(0)
  const [marketTab, setMarketTab] = useState<'Book' | 'Trades'>('Book')
  const [bookViewMode, setBookViewMode] = useState<'both' | 'asks' | 'bids'>('both')
  const [chartRange, setChartRange] = useState('All')
  const [candleInterval, setCandleInterval] = useState<CandleInterval>('1m')
  const [ordersTab, setOrdersTab] = useState<'open' | 'history'>('open')
  const [sidebarPanel, setSidebarPanel] = useState<SidebarPanel | null>(null)
  const [token, setToken] = useState<string | null>(() => getAccessToken())
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | null>(null)
  const [candles, setCandles] = useState<MarketChartCandle[]>([])
  const [asks, setAsks] = useState<BookRow[]>([])
  const [bids, setBids] = useState<BookRow[]>([])
  const [balances, setBalances] = useState<ApiBalance[]>([])
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [trades, setTrades] = useState<MarketTrade[]>([])
  const [marketConnected, setMarketConnected] = useState(false)
  const [marketLoading, setMarketLoading] = useState(true)
  const [marketError, setMarketError] = useState('')
  const [accountError, setAccountError] = useState('')
  const [orderSubmitting, setOrderSubmitting] = useState(false)
  const [clock, setClock] = useState(() => new Date())
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')

  const currentPrice = candles[candles.length - 1]?.close ?? trades[0]?.price ?? null
  const orderValue = useMemo(() => Number(price || 0) * Number(quantity || 0), [price, quantity])
  const quoteBalance = Number(balances.find((balance) => balance.asset === 'USDC')?.available ?? 0)
  const baseBalance = Number(balances.find((balance) => balance.asset === 'SOL')?.available ?? 0)
  const openOrders = orders.filter((order) => order.status === 'OPEN' || order.status === 'PARTIALLY_FILLED')
  const totalAskDepth = asks.reduce((total, row) => total + row.size, 0)
  const totalBidDepth = bids.reduce((total, row) => total + row.size, 0)
  const totalDepth = totalAskDepth + totalBidDepth
  const maxAskTotal = useMemo(() => Math.max(...asks.map((r) => r.total), 1), [asks])
  const maxBidTotal = useMemo(() => Math.max(...bids.map((r) => r.total), 1), [bids])
  const bidDepthPercent = totalDepth ? Math.round(totalBidDepth / totalDepth * 100) : 50
  const dayCandles = candles.filter((candle) => candle.t >= Date.now() - 24 * 60 * 60 * 1000)
  const dayOpen = dayCandles[0]?.open
  const dayChange = dayOpen && currentPrice != null ? ((currentPrice - dayOpen) / dayOpen) * 100 : null
  const dayHigh = dayCandles.length ? Math.max(...dayCandles.map((candle) => candle.high)) : null
  const dayLow = dayCandles.length ? Math.min(...dayCandles.map((candle) => candle.low)) : null
  const dayVolume = dayCandles.reduce((total, candle) => total + candle.volume, 0)
  const latestCandle = candles[candles.length - 1]

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1_000)
    return () => window.clearInterval(timer)
  }, [])

  function updatePercent(value: number) {
    setPercent(value)
    const balance = side === 'Buy' ? quoteBalance : baseBalance
    const referencePrice = Number(price) || currentPrice
    const availableQuantity = side === 'Buy' ? (referencePrice ? balance / referencePrice : 0) : balance
    setQuantity(value ? (availableQuantity * value / 100).toFixed(4) : '0')
  }

  useEffect(() => {
    if (!token) {
      setUser(null)
      return
    }
    let active = true
    apiRequest<{ user: AuthUser }>('/auth/me')
      .then(({ user: verifiedUser }) => { if (active) setUser(verifiedUser) })
      .catch((error: unknown) => {
        if (!active) return
        setToken(null)
        setUser(null)
        setAccessToken(null)
        setNotice(error instanceof Error ? error.message : 'Your session expired. Please log in again.')
      })
    return () => { active = false }
  }, [token])

  useEffect(() => {
    let active = true
    setMarketError('')
    setMarketLoading(true)
    Promise.all([
      apiRequest<CandleResponse>(`/market/${market}/candles?interval=${candleInterval}&limit=240`),
      apiRequest<{ trades: Omit<MarketTrade, 'type' | 'side'>[] }>(`/market/${market}/trades?limit=50`),
      apiRequest<DepthResponse>(`/depth/${market}`)
    ]).then(([candleResponse, tradeResponse, depth]) => {
      if (!active) return
      const sortedAsks = makeBookRows((depth.asks ?? []).slice().sort((a, b) => a.price - b.price))
      const sortedBids = makeBookRows((depth.bids ?? []).slice().sort((a, b) => b.price - a.price))
      setAsks(sortedAsks)
      setBids(sortedBids)
      setTrades(tradeResponse.trades.map((trade) => ({ ...trade, type: 'TRADE_UPDATE' })))

      const apiCandles = candleResponse.candles ?? []
      if (apiCandles.length >= 80) {
        setCandles(apiCandles)
      } else {
        const stepMs = intervalMsMap[candleInterval]
        const bestAsk = sortedAsks[0]?.price
        const bestBid = sortedBids[0]?.price
        if (apiCandles.length === 0) {
          const anchor = bestAsk != null && bestBid != null ? (bestAsk + bestBid) / 2 : bestAsk ?? bestBid ?? 60
          setCandles(buildTwoHourSeedCandles(candleInterval, anchor))
        } else {
          const neededSeed = Math.max(24, 80 - apiCandles.length)
          const firstReal = apiCandles[0]
          const seed = buildTwoHourSeedCandles(
            candleInterval,
            firstReal.open,
            firstReal.t - stepMs,
            neededSeed
          )
          setCandles([...seed, ...apiCandles])
        }
      }
    }).catch((error: unknown) => {
      if (active) setMarketError(error instanceof Error ? error.message : 'Market data is unavailable')
    }).finally(() => {
      if (active) setMarketLoading(false)
    })
    return () => { active = false }
  }, [candleInterval])

  useEffect(() => {
    let stopped = false
    let socket: WebSocket | null = null
    let reconnectTimer = 0
    let attempt = 0

    const connect = () => {
      if (stopped) return
      socket = new WebSocket(marketSocketUrl)
      socket.onopen = () => {
        attempt = 0
        setMarketConnected(true)
        socket?.send(JSON.stringify({
          method: 'SUBSCRIBE',
          params: [`market:depth:${market}`, `market:trades:${market}`]
        }))
      }
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as DepthMessage | MarketTrade
          if (message.market !== market) return
          if (message.type === 'DEPTH_UPDATE') {
            const depth = message as DepthMessage
            setAsks(makeBookRows(depth.asks.slice().sort((a, b) => a.price - b.price)))
            setBids(makeBookRows(depth.bids.slice().sort((a, b) => b.price - a.price)))
          } else if (message.type === 'TRADE_UPDATE') {
            const trade = message as MarketTrade
            setTrades((current) => [trade, ...current.filter((previous) => previous.id !== trade.id)].slice(0, 50))
            const bucketMs = intervalMsMap[candleInterval]
            const bucket = Math.floor(trade.t / bucketMs) * bucketMs
            setCandles((current) => {
              const index = current.findIndex((candle) => candle.t === bucket)
              if (index < 0) {
                return [...current, { t: bucket, open: trade.price, high: trade.price, low: trade.price, close: trade.price, volume: trade.quantity }].slice(-500)
              }
              return current.map((candle, candleIndex) => candleIndex === index
                ? { ...candle, high: Math.max(candle.high, trade.price), low: Math.min(candle.low, trade.price), close: trade.price, volume: candle.volume + trade.quantity }
                : candle)
            })
          }
        } catch (error) {
          console.error('Unable to process market stream update', error)
        }
      }
      socket.onclose = () => {
        setMarketConnected(false)
        if (!stopped) {
          const delay = Math.min(1000 * 2 ** attempt, 15_000)
          attempt += 1
          reconnectTimer = window.setTimeout(connect, delay)
        }
      }
      socket.onerror = () => socket?.close()
    }

    connect()
    return () => {
      stopped = true
      window.clearTimeout(reconnectTimer)
      socket?.close()
    }
  }, [candleInterval])

  useEffect(() => {
    if (!user) {
      setBalances([])
      setOrders([])
      return
    }
    let active = true
    const refreshAccount = async () => {
      try {
        const [balanceResponse, orderResponse] = await Promise.all([
          apiRequest<{ balances: ApiBalance[] }>('/balance'),
          apiRequest<{ orders: ApiOrder[] }>('/orders')
        ])
        if (active) {
          setBalances(balanceResponse.balances)
          setOrders(orderResponse.orders)
          setAccountError('')
        }
      } catch (error) {
        if (active) setAccountError(error instanceof Error ? error.message : 'Unable to load account data')
      }
    }
    void refreshAccount()
    const timer = window.setInterval(() => void refreshAccount(), 5_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [user])

  async function placeOrder() {
    if (!user) {
      setAuthMode('signin')
      return
    }
    if (!Number.isFinite(Number(price)) || Number(price) <= 0 || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
      setNotice('Enter a valid price and quantity.')
      return
    }
    setOrderSubmitting(true)
    try {
      const result = await apiRequest<{ orderId: string }>('/orders', {
        method: 'POST',
        body: JSON.stringify({ market, side: side.toUpperCase(), quantity: Number(quantity), price: Number(price) })
      })
      setNotice('Limit order submitted.')
      toast.success('Limit order submitted.')
      const response = await apiRequest<{ orders: ApiOrder[] }>('/orders')
      setOrders(response.orders)
      if (!response.orders.some((order) => order.id === result.orderId)) {
        setOrders((current) => [{
          id: result.orderId, market, side: side.toUpperCase() as ApiOrder['side'], price: Number(price),
          quantity: Number(quantity), filled: 0, status: 'OPEN', createdAt: new Date().toISOString()
        }, ...current])
      }
      const balanceResponse = await apiRequest<{ balances: ApiBalance[] }>('/balance')
      setBalances(balanceResponse.balances)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to submit limit order.')
    } finally {
      setOrderSubmitting(false)
    }
  }

  async function cancelOrder(orderId: string) {
    try {
      await apiRequest(`/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' })
      setOrders((current) => current.filter((order) => order.id !== orderId))
      setNotice('Order cancelled.')
      toast.success('Order cancelled.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to cancel order.')
    }
  }

  return (
    <div className="exchange-app">
      <Toaster theme="dark" position="bottom-right" />
      <aside className="exchange-sidebar">
        <Link className="exchange-brand" to="/prototypes/homepage" aria-label="CryptoLattice home">
          <CryptoLatticeLogo theme="dark" markClassName="h-7 w-7" />
        </Link>
        <nav className="exchange-nav" aria-label="Main navigation">
          <Link className="exchange-nav-item" to="/prototypes/homepage"><Home size={17} />Home</Link>
          <Link className="exchange-nav-item selected" to="/trade"><CandlestickChart size={17} />Trade<ChevronDown className="nav-chevron" size={14} /></Link>
          <button
            className={`exchange-nav-item sidebar-panel-trigger${sidebarPanel === 'balances' ? ' selected' : ''}`}
            type="button"
            aria-expanded={sidebarPanel === 'balances'}
            onClick={() => {
              if (!user) {
                setAuthMode('signin')
                return
              }
              setSidebarPanel(sidebarPanel === 'balances' ? null : 'balances')
            }}
          >
            <WalletCards size={17} />Balance
          </button>
          <button
            className={`exchange-nav-item sidebar-panel-trigger${sidebarPanel === 'orders' ? ' selected' : ''}`}
            type="button"
            aria-expanded={sidebarPanel === 'orders'}
            onClick={() => {
              if (!user) {
                setAuthMode('signin')
                return
              }
              setSidebarPanel(sidebarPanel === 'orders' ? null : 'orders')
            }}
          >
            <ClipboardList size={17} />Orders
          </button>
        </nav>
      </aside>

      <AnimatePresence initial={false}>
        {user && sidebarPanel && (
          <motion.aside
            key={sidebarPanel}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
            className="flex h-screen w-80 shrink-0 flex-col border-r border-white/[0.08] bg-[#0c0c0e]"
            aria-label={sidebarPanel === 'balances' ? 'Balances' : 'Orders'}
          >
            <header className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#ededed]">
                  {sidebarPanel === 'balances' ? 'Balances' : 'My Orders'}
                </div>
                <div className="truncate text-[11px] text-[#85858b]">{user.email}</div>
              </div>
              <button
                type="button"
                aria-label="Close sidebar panel"
                onClick={() => setSidebarPanel(null)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#85858b] transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <X size={15} />
              </button>
            </header>

            {sidebarPanel === 'balances' ? (
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {balances.length ? balances.map((asset) => {
                  const avail = Number(asset.available)
                  const locked = Number(asset.locked)
                  return (
                    <div
                      key={asset.asset}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#111113] p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <CoinGlyph symbol={asset.asset} className="h-7 w-7" />
                        <div>
                          <div className="text-xs font-semibold text-[#ededed]">{asset.asset}</div>
                          <div className="text-[11px] text-[#85858b] tabular-nums">
                            Avail {format(avail, 4)}
                          </div>
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="text-xs font-semibold text-[#ededed]">
                          {format(avail + locked, 4)}
                        </div>
                        <div className="text-[11px] text-[#85858b]">
                          Locked {format(locked, 4)}
                        </div>
                      </div>
                    </div>
                  )
                }) : (
                  <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-4 text-center text-xs text-[#85858b]">
                    {accountError || 'No balances found.'}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-1 flex-col overflow-hidden p-3">
                <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#111113] p-1">
                  <button
                    type="button"
                    onClick={() => setOrdersTab('open')}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      ordersTab === 'open' ? 'bg-[#1c1c1f] text-white' : 'text-[#85858b] hover:text-white'
                    }`}
                  >
                    Open ({openOrders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrdersTab('history')}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      ordersTab === 'history' ? 'bg-[#1c1c1f] text-white' : 'text-[#85858b] hover:text-white'
                    }`}
                  >
                    History ({orders.length - openOrders.length})
                  </button>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto">
                  {(() => {
                    const visibleOrders = ordersTab === 'open'
                      ? openOrders
                      : orders.filter((order) => order.status === 'FILLED' || order.status === 'CANCELLED')
                    if (!visibleOrders.length) {
                      return (
                        <div className="rounded-xl border border-white/[0.06] bg-[#111113] p-4 text-center text-xs text-[#85858b]">
                          {accountError || (ordersTab === 'open' ? 'No open orders.' : 'No completed or cancelled orders.')}
                        </div>
                      )
                    }
                    return visibleOrders.map((order) => {
                      const fillPct = order.quantity > 0 ? Math.min(100, (order.filled / order.quantity) * 100) : 0
                      const isOpen = order.status === 'OPEN' || order.status === 'PARTIALLY_FILLED'
                      const fills = order.trades ?? []
                      return (
                        <div
                          key={order.id}
                          className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111113] p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className={`text-xs font-semibold ${order.side === 'BUY' ? 'text-[#4cc38a]' : 'text-[#e5484d]'}`}>
                                {order.side} {order.market.replace('_', '/')}
                              </div>
                              <div className="text-[11px] text-[#85858b]" title={order.id}>
                                #{order.id.slice(0, 8)} · {order.status.replace('_', ' ')}
                              </div>
                            </div>
                            <div className="text-right tabular-nums">
                              <div className="text-xs font-medium text-[#ededed]">
                                {format(order.filled, 4)} / {format(order.quantity, 4)} ({fillPct.toFixed(0)}%)
                              </div>
                              <div className="text-[11px] text-[#85858b]">@ {format(order.price)}</div>
                            </div>
                          </div>

                          <div className="h-1 overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              style={{ width: `${fillPct}%` }}
                              className={`h-full transition-[width] duration-200 ${order.side === 'BUY' ? 'bg-[#4cc38a]' : 'bg-[#e5484d]'}`}
                            />
                          </div>

                          {isOpen && (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => void cancelOrder(order.id)}
                                className="rounded-md border border-white/[0.1] bg-[#18181b] px-2.5 py-1 text-[11px] font-medium text-[#ededed] transition-colors hover:border-white/25 hover:bg-[#242427]"
                              >
                                Cancel
                              </button>
                            </div>
                          )}

                          {fills.length > 0 && (
                            <div className="space-y-0.5 border-l-2 border-white/[0.12] pl-2 text-[11px] text-[#a1a1aa]">
                              {fills.map((fill) => (
                                <div key={fill.id}>
                                  Trade #{fill.tradeId}: {format(fill.quantity, 4)} SOL @ {format(fill.price)}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })
                  })()}
                </div>
              </div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      <div className="exchange-main">
        <header className="exchange-topbar">
          <label className="exchange-search">
            <Search size={15} />
            <input aria-label="Search markets" placeholder="Search markets, stocks, and more" value={search} onChange={(event) => setSearch(event.target.value)} />
            <kbd>/</kbd>
          </label>
          <div className="topbar-actions">
            {user ? (
              <>
                <span className="signed-in-email">{user.email}</span>
                <button
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141416] px-3 text-xs font-medium text-[#ededed] transition-colors hover:border-white/20 hover:bg-[#1c1c1f]"
                  type="button"
                  onClick={() => {
                    setAccessToken(null)
                    setToken(null)
                    setUser(null)
                    setSidebarPanel(null)
                    toast.success('Logged out.')
                  }}
                >
                  <LogOut size={13} />
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <>
                <button className="login-button" type="button" onClick={() => setAuthMode('signin')}>Log in</button>
                <button className="signup-button" type="button" onClick={() => setAuthMode('signup')}>Sign up</button>
              </>
            )}
          </div>
        </header>

        <div className="exchange-layout">
          <main className="exchange-left">
            <section className="market-summary">
              <div className="market-pair">
                <CoinGlyph symbol="SOL" className="h-6 w-6" />
                <strong>SOL/USDC</strong>
                <ChevronDown size={16} className="muted-icon" />
              </div>
              <strong className="market-last-price">{currentPrice == null ? '—' : format(currentPrice)}</strong>
              <div className="market-stat"><span>24H Change</span><b className={dayChange == null ? '' : dayChange >= 0 ? 'up-text' : 'down-text'}>{dayChange == null ? '—' : `${dayChange >= 0 ? '+' : ''}${dayChange.toFixed(2)}%`}</b></div>
              <div className="market-stat"><span>24H High</span><b>{dayHigh == null ? '—' : format(dayHigh)}</b></div>
              <div className="market-stat"><span>24H Low</span><b>{dayLow == null ? '—' : format(dayLow)}</b></div>
              <div className="market-stat volume-stat"><span>24H Volume (SOL)</span><b>{dayVolume ? format(dayVolume, 2) : '—'}</b></div>
            </section>

            <div className="exchange-board">
              <section className="chart-card">
                <div className="chart-tabs-row">
                  <div className="chart-tabs">
                    <button className="exchange-tab active" type="button">Chart</button>
                    <button className="exchange-tab" type="button" onClick={() => setNotice('Depth chart is coming soon.')}>Depth</button>
                    <button className="exchange-tab" type="button" onClick={() => setNotice('Margin panel is coming soon.')}>Margin</button>
                    <button className="exchange-tab" type="button" onClick={() => setNotice('Market info is coming soon.')}>Market Info</button>
                  </div>
                </div>
                <div className="chart-tools">
                  {(['1m', '5m', '15m', '1h'] as const).map((intervalOption) => (
                    <button
                      key={intervalOption}
                      type="button"
                      className={candleInterval === intervalOption ? 'tool-accent' : ''}
                      onClick={() => setCandleInterval(intervalOption)}
                    >
                      {intervalOption}
                    </button>
                  ))}
                  <span className="tool-divider" />
                  <button type="button"><CandlestickChart size={15} /></button><span className="tool-divider" />
                  <button type="button"><SlidersHorizontal size={15} /> Indicators</button>
                  <button className="tool-accent" type="button">OL</button>
                  <button className="tool-accent" type="button">TE</button>
                  <button className="undo-tool" type="button" aria-label="Undo">↶</button>
                  <div className="tools-spacer" />
                  <button type="button" aria-label="Chart settings"><Settings2 size={16} /></button>
                  <button type="button" aria-label="Fullscreen">⛶</button>
                  <button type="button" aria-label="Screenshot">▧</button>
                  <button className="reset-tool" type="button">Reset</button>
                </div>
                <div className="chart-body">
                  <div className="chart-instrument-title"><span>SOL/USDC · {candleInterval}</span><i className={marketConnected ? 'is-connected' : ''} /><span>{marketConnected ? 'Live stream' : marketError || 'Connecting to market stream…'}</span>{latestCandle && <><span>O <b>{format(latestCandle.open)}</b></span><span>H <b>{format(latestCandle.high)}</b></span><span>L <b>{format(latestCandle.low)}</b></span><span>C <b>{format(latestCandle.close)}</b></span></>}</div>
                  <MarketChart data={candles} symbol="SOL/USDC" name="Solana" height={460} chartRange={chartRange} loading={marketLoading} live={marketConnected} />
                  <div className="chart-bottom-tools">
                    <div className="range-shortcuts">
                      {['All', '1y', '6m', '3m', '1m', '5d', '1d'].map((range) => <button key={range} type="button" className={chartRange === range ? 'active' : ''} onClick={() => setChartRange(range)}>{range}</button>)}
                      <button type="button" aria-label="Calendar">▣</button>
                    </div>
                    <div className="chart-clock">{clock.toLocaleTimeString('en-GB', { timeZone: 'UTC' })} (UTC)&nbsp;&nbsp; <span>%</span>&nbsp; log&nbsp; <b>auto</b></div>
                  </div>
                </div>
              </section>

              <section className="book-card">
                <div className="book-tabs">
                  <button className={marketTab === 'Book' ? 'active' : ''} type="button" onClick={() => setMarketTab('Book')}>Book</button>
                  <button className={marketTab === 'Trades' ? 'active' : ''} type="button" onClick={() => setMarketTab('Trades')}>Trades</button>
                </div>
                {marketTab === 'Book' ? (
                  <>
                    <div className="book-tools">
                      <span className="book-view-options">
                        <button type="button" className={`book-mode-btn ${bookViewMode === 'both' ? 'active' : ''}`} title="Both bids & asks" onClick={() => setBookViewMode('both')}>☷</button>
                        <button type="button" className={`book-mode-btn red ${bookViewMode === 'asks' ? 'active' : ''}`} title="Asks only" onClick={() => setBookViewMode('asks')}>▥</button>
                        <button type="button" className={`book-mode-btn green ${bookViewMode === 'bids' ? 'active' : ''}`} title="Bids only" onClick={() => setBookViewMode('bids')}>☷</button>
                        <LockKeyhole size={13} className="book-lock-icon" />
                      </span>
                      <span className="book-step">− &nbsp; .01 &nbsp; <b>＋</b></span>
                    </div>
                    <div className="book-column-head"><span>Price (USDC)</span><span>Size (SOL)</span><span>Total (SOL)</span></div>
                    <div className="book-content-scroll">
                      {(bookViewMode === 'both' || bookViewMode === 'asks') && (
                        <div className="book-rows asks">
                          {(bookViewMode === 'both' ? asks.slice(0, 11) : asks.slice(0, 22)).reverse().map((row) => (
                            <BookLine key={`ask-${row.price}`} row={row} type="ask" maxTotal={maxAskTotal} />
                          ))}
                        </div>
                      )}
                      <div className="book-mid-price">
                        <strong>{currentPrice == null ? '—' : format(currentPrice)}</strong>
                        <span>⌄</span>
                      </div>
                      {(bookViewMode === 'both' || bookViewMode === 'bids') && (
                        <div className="book-rows bids">
                          {(bookViewMode === 'both' ? bids.slice(0, 11) : bids.slice(0, 22)).map((row) => (
                            <BookLine key={`bid-${row.price}`} row={row} type="bid" maxTotal={maxBidTotal} />
                          ))}
                        </div>
                      )}
                    </div>
                    {(asks.length === 0 && bids.length === 0) && <span className="book-empty">{marketError || 'Waiting for order book data…'}</span>}
                    <div className="book-depth-bar">
                      <span>{bidDepthPercent}%</span>
                      <div className="depth-bar-track">
                        <div className="depth-bar-bid" style={{ width: `${bidDepthPercent}%` }} />
                        <div className="depth-bar-ask" style={{ width: `${100 - bidDepthPercent}%` }} />
                      </div>
                      <b>{100 - bidDepthPercent}%</b>
                    </div>
                  </>
                ) : (
                  <div className="trades-view">
                    <div className="book-column-head"><span>Price (USDC)</span><span>Size (SOL)</span><span>Time</span></div>
                    {trades.map((trade) => <div className={`trade-line ${trade.side === 'BUY' ? 'up' : trade.side === 'SELL' ? 'down' : 'neutral'}`} key={trade.id}><b>{format(trade.price)}</b><span>{format(trade.quantity, 4)}</span><span>{new Date(trade.t).toLocaleTimeString()}</span></div>)}
                    {trades.length === 0 && <span className="book-empty">No recent trades.</span>}
                  </div>
                )}
              </section>
            </div>

          </main>

          <aside className="exchange-rail">
            <section className="order-entry">
              <div className="buy-sell-toggle">
                <button className={side === 'Buy' ? 'buy active' : ''} type="button" onClick={() => { setSide('Buy'); setPercent(0) }}>Buy</button>
                <button className={side === 'Sell' ? 'sell active' : ''} type="button" onClick={() => { setSide('Sell'); setPercent(0) }}>Sell</button>
              </div>
              <div className="order-type-tabs">
                <span className="order-type-selected">Limit</span>
              </div>
              <div className="order-balance">Balance <span>{user ? `${format(side === 'Buy' ? quoteBalance : baseBalance, 4)} ${side === 'Buy' ? 'USDC' : 'SOL'}` : 'Log in to view'}</span></div>
              <label className="input-caption">Price <button type="button" disabled={currentPrice == null} onClick={() => { if (currentPrice != null) setPrice(String(currentPrice)) }}>Mid&nbsp; <span>BBO</span></button></label>
              <div className="order-input">
                <input aria-label="Price" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
                <span className="dollar-chip">$</span>
              </div>
              <label className="input-caption quantity-caption">Quantity <span>SOL</span></label>
              <div className="order-input">
                <input aria-label="Quantity" type="number" value={quantity} onChange={(event) => { setQuantity(event.target.value); setPercent(0) }} min="0" step="0.01" />
                <span className="solana-mark small"><i /><i /><i /></span>
              </div>
              <div className="allocation-slider">
                <input aria-label="Order size percentage" type="range" min="0" max="100" step="25" value={percent} onChange={(event) => updatePercent(Number(event.target.value))} />
                <div className="slider-marks">{[0, 25, 50, 75, 100].map((mark) => <button key={mark} type="button" aria-label={`${mark}%`} onClick={() => updatePercent(mark)} className={percent >= mark && mark > 0 ? 'reached' : ''} />)}</div>
                <span>{percent}%</span>
              </div>
              <label className="input-caption value-caption">Order Value</label>
              <div className="order-input value-input">
                <span>{format(orderValue, 2)}</span>
                <span className="dollar-chip">$</span>
              </div>
              <button className={`trade-cta ${side === 'Buy' ? 'signup-cta' : 'sell-cta'}`} type="button" disabled={orderSubmitting} onClick={() => void placeOrder()}>{orderSubmitting ? 'Submitting…' : user ? `${side} SOL` : 'Log in to trade'}</button>
            </section>
          </aside>
        </div>
      </div>

      {notice && <div className="exchange-notice" role="status">{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={15} /></button></div>}
      {authMode && <AuthDialog initialMode={authMode} onClose={() => setAuthMode(null)} onAuthenticated={(result) => {
        setAccessToken(result.token)
        setToken(result.token)
        setUser(result.user)
        setAuthMode(null)
        setNotice(result.message ?? 'Signed in successfully.')
      }} />}
    </div>
  )
}

function BookLine({ row, type, maxTotal }: { row: BookRow; type: 'ask' | 'bid'; maxTotal: number }) {
  const width = Math.min(100, Math.max(2, (row.total / (maxTotal || 1)) * 100))
  return <div className={`book-line ${type}`}>
    <div className="book-depth-fill" style={{ width: `${width}%` }} />
    <span>{format(row.price)}</span><span>{format(row.size, 2)}</span><span>{format(row.total, 2)}</span>
  </div>
}
