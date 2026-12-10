import axios from "axios";
import "dotenv/config";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3001";
const MARKET = "SOL_USDC";

const MM_EMAIL = process.env.MARKET_MAKER_EMAIL ?? "marketmaker@cryptolattice.com";
const MM_PASSWORD = process.env.MARKET_MAKER_PASSWORD ?? "MarketMakerPassword123!";
const TAKER_EMAIL = process.env.MARKET_TAKER_EMAIL ?? "markettaker@cryptolattice.com";
const TAKER_PASSWORD = process.env.MARKET_TAKER_PASSWORD ?? "MarketTakerPassword123!";

const TICK_MS = Number(process.env.TICK_MS ?? 1500);
const REAL_PRICE_REFRESH_MS = 10_000;
const LADDER_LEVELS = Number(process.env.LADDER_LEVELS ?? 13);
const LADDER_SPREAD_BPS = 20; // 0.20% spread
const LADDER_PER_LEVEL_BPS = 10; // 0.10% distance per level
const STALE_BPS = 60; // cancel orders > 0.60% away from target
const RANDOM_CANCEL_PROBABILITY = Number(process.env.RANDOM_CANCEL_PROBABILITY ?? 0.1);

const MAKER_BASE_QTY = 0.5;
const TAKER_MIN_QTY = 0.05;
const TAKER_MAX_QTY = 0.25;
const PRICE_TICK_SIZE = 0.25;

let authToken: string | null = null;
let takerToken: string | null = null;
let currentTargetPrice = 150.0;
let isTicking = false;

interface DepthLevel {
    price: number;
    quantity: number;
}

interface DepthResponse {
    market: string;
    bids?: DepthLevel[];
    asks?: DepthLevel[];
}

interface OpenOrder {
    id: string;
    market: string;
    side: "BUY" | "SELL";
    price: number;
    quantity: number;
    filled: number;
    status: string;
}

function getAuthHeaders(token: string | null = authToken) {
    return {
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
    };
}

async function authenticateAccount(email: string, password: string, label: string): Promise<string | null> {
    console.log(`[MM] Authenticating ${label} account: ${email}...`);
    try {
        const signinRes = await axios.post(`${BASE_URL}/api/v1/auth/signin`, {
            email,
            password,
        });
        if (signinRes.data?.token) {
            console.log(`[MM] ${label} logged in successfully.`);
            await ensureSufficientBalance(signinRes.data.token, label);
            return signinRes.data.token as string;
        }
    } catch {
        // user may not exist yet, try signup
    }

    try {
        console.log(`[MM] ${label} account not found. Creating account...`);
        const signupRes = await axios.post(`${BASE_URL}/api/v1/auth/signup`, {
            email,
            password,
        });
        if (signupRes.data?.token) {
            console.log(`[MM] ${label} account created and authenticated.`);
            await ensureSufficientBalance(signupRes.data.token, label);
            return signupRes.data.token as string;
        }
    } catch (err) {
        console.error(`[MM] ${label} authentication failed:`, (err as Error).message);
    }
    return null;
}

async function authenticate(): Promise<void> {
    authToken = await authenticateAccount(MM_EMAIL, MM_PASSWORD, "Maker");
    takerToken = await authenticateAccount(TAKER_EMAIL, TAKER_PASSWORD, "Taker");
}

async function ensureSufficientBalance(token: string, label = "Maker"): Promise<void> {
    if (!token) return;
    try {
        const { data } = await axios.get(`${BASE_URL}/api/v1/balance`, getAuthHeaders(token));
        const balances = (data.balances ?? []) as { asset: string; available: string }[];
        const solBal = Number(balances.find((b) => b.asset === "SOL")?.available ?? 0);
        const usdcBal = Number(balances.find((b) => b.asset === "USDC")?.available ?? 0);

        console.log(`[MM:${label}] Balances: ${solBal.toFixed(2)} SOL | ${usdcBal.toFixed(2)} USDC`);

        if (solBal < 100) {
            console.log(`[MM:${label}] Depositing initial SOL liquidity...`);
            await axios.post(
                `${BASE_URL}/api/v1/balance/deposit`,
                { asset: "SOL", amount: 5000 },
                getAuthHeaders(token),
            );
        }
        if (usdcBal < 10000) {
            console.log(`[MM:${label}] Depositing initial USDC liquidity...`);
            await axios.post(
                `${BASE_URL}/api/v1/balance/deposit`,
                { asset: "USDC", amount: 1_000_000 },
                getAuthHeaders(token),
            );
        }
    } catch (err) {
        console.error(`[MM:${label}] Failed to verify/deposit balance:`, (err as Error).message);
    }
}

async function fetchLiveSolPrice(): Promise<number> {
    // 1. Try Binance public spot ticker (free, no auth needed)
    try {
        const { data } = await axios.get<{ price: string }>(
            "https://api.binance.com/api/v3/ticker/price?symbol=SOLUSDC",
            { timeout: 4000 },
        );
        const p = Number(data.price);
        if (Number.isFinite(p) && p > 0) return p;
    } catch {
        /* fallback to Coinbase */
    }

    // 2. Try Coinbase public spot
    try {
        const { data } = await axios.get<{ data: { amount: string } }>(
            "https://api.coinbase.com/v2/prices/SOL-USD/spot",
            { timeout: 4000 },
        );
        const p = Number(data.data.amount);
        if (Number.isFinite(p) && p > 0) return p;
    } catch {
        /* fallback to internal exchange trade */
    }

    // 3. Try internal recent trades
    try {
        const { data } = await axios.get<{ trades: { price: number }[] }>(
            `${BASE_URL}/api/v1/market/${MARKET}/trades?limit=1`,
            { timeout: 2000 },
        );
        const lastTrade = data.trades?.[0]?.price;
        if (lastTrade && lastTrade > 0) return lastTrade;
    } catch {
        /* fallback */
    }

    return currentTargetPrice || 150.0;
}

async function refreshPrice(): Promise<void> {
    try {
        const livePrice = await fetchLiveSolPrice();
        if (Number.isFinite(livePrice) && livePrice > 0) {
            currentTargetPrice = Math.round(livePrice);
            console.log(`[MM] Reference ${MARKET} price: $${currentTargetPrice}`);
        }
    } catch (err) {
        console.error("[MM] refreshPrice error:", (err as Error).message);
    }
}

async function getDepth(): Promise<DepthResponse | null> {
    try {
        const { data } = await axios.get<DepthResponse>(`${BASE_URL}/api/v1/depth/${MARKET}`);
        return data;
    } catch {
        return null;
    }
}

async function getOpenOrders(): Promise<OpenOrder[]> {
    if (!authToken) return [];
    try {
        const { data } = await axios.get<{ orders: OpenOrder[] }>(
            `${BASE_URL}/api/v1/orders`,
            getAuthHeaders(),
        );
        return (data.orders ?? []).filter(
            (o) => (o.status === "OPEN" || o.status === "PARTIALLY_FILLED") && o.market === MARKET,
        );
    } catch {
        return [];
    }
}

async function placeOrder(side: "BUY" | "SELL", price: number, quantity: number, token: string | null = authToken): Promise<void> {
    if (!token) return;
    const cleanPrice = Number(price.toFixed(2));
    try {
        await axios.post(
            `${BASE_URL}/api/v1/orders`,
            {
                market: MARKET,
                side,
                price: cleanPrice,
                quantity: Number(quantity.toFixed(3)),
            },
            getAuthHeaders(token),
        );
    } catch (err) {
        console.warn(`[MM] placeOrder(${side} @ ${cleanPrice}) failed:`, (err as Error).message);
    }
}

async function cancelOrder(orderId: string): Promise<void> {
    if (!authToken) return;
    try {
        await axios.delete(`${BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}?market=${encodeURIComponent(MARKET)}`, getAuthHeaders());
    } catch (err) {
        console.warn(`[MM] cancelOrder(${orderId}) failed:`, (err as Error).message);
    }
}

function quantize(price: number): number {
    return Number((Math.round(price / PRICE_TICK_SIZE) * PRICE_TICK_SIZE).toFixed(2));
}

async function tickMarket(): Promise<void> {
    if (isTicking) return;
    if (!authToken) {
        await authenticate();
        if (!authToken) return;
    }
    isTicking = true;

    try {
        const target = currentTargetPrice;
        if (!target || target <= 0) return;

        const [depth, openOrders] = await Promise.all([getDepth(), getOpenOrders()]);

        const bids = depth?.bids ?? [];
        const asks = depth?.asks ?? [];
        const bestBid = bids.length ? Math.max(...bids.map((b) => b.price)) : null;
        const bestAsk = asks.length ? Math.min(...asks.map((a) => a.price)) : null;

        const localMid =
            bestBid !== null && bestAsk !== null
                ? (bestBid + bestAsk) / 2
                : (bestBid ?? bestAsk ?? target);

        // 1. Place new maker ladder orders only for price levels not already covered by open orders
        const midTarget = quantize(target);
        const existingKeys = new Set(openOrders.map((o) => `${o.side}:${quantize(o.price).toFixed(2)}`));
        const placePromises: Promise<void>[] = [];

        for (let i = 1; i <= LADDER_LEVELS; i++) {
            const bidPrice = quantize(midTarget - i * PRICE_TICK_SIZE);
            const askPrice = quantize(midTarget + i * PRICE_TICK_SIZE);

            if (bidPrice > 0 && askPrice > bidPrice) {
                const qty = MAKER_BASE_QTY * (0.8 + Math.random() * 0.8) * (1 + i * 0.15);
                if (!existingKeys.has(`BUY:${bidPrice.toFixed(2)}`)) {
                    placePromises.push(placeOrder("BUY", bidPrice, qty));
                }
                if (!existingKeys.has(`SELL:${askPrice.toFixed(2)}`)) {
                    placePromises.push(placeOrder("SELL", askPrice, qty));
                }
            }
        }

        await Promise.allSettled(placePromises);

        // 2. Taker churn from separate taker account (avoids Self-Trade Prevention so trades & candles actually execute)
        if (takerToken && bestBid !== null && bestAsk !== null && Math.random() < 0.75) {
            const takerQty = TAKER_MIN_QTY + Math.random() * (TAKER_MAX_QTY - TAKER_MIN_QTY);
            const side: "BUY" | "SELL" = Math.random() < 0.5 ? "BUY" : "SELL";
            const takerPrice = quantize(side === "BUY" ? bestAsk : bestBid);
            await placeOrder(side, takerPrice, takerQty, takerToken);
        }

        // 3. Cancel stale / crossing orders AFTER new liquidity is on the book
        const staleAbs = Math.max((LADDER_LEVELS + 2) * PRICE_TICK_SIZE, (midTarget * STALE_BPS) / 10_000);
        const cancelPromises: Promise<void>[] = [];

        for (const o of openOrders) {
            const p = o.price;
            const tooFar = Math.abs(p - target) > staleAbs;
            const wrongSide =
                (o.side === "BUY" && p >= target) || (o.side === "SELL" && p <= target);
            const keepBookPopulated = openOrders.length > LADDER_LEVELS;
            if (tooFar || wrongSide || (keepBookPopulated && Math.random() < RANDOM_CANCEL_PROBABILITY)) {
                cancelPromises.push(cancelOrder(o.id));
            }
        }
        await Promise.allSettled(cancelPromises);
    } catch (err) {
        console.error("[MM] tick error:", (err as Error).message);
    } finally {
        isTicking = false;
    }
}

async function main() {
    console.log(`Starting Solana Market Maker for ${MARKET}...`);
    await authenticate();
    await refreshPrice();

    setInterval(refreshPrice, REAL_PRICE_REFRESH_MS);
    setInterval(tickMarket, TICK_MS);

    // Initial tick
    await tickMarket();
}

main().catch((err) => {
    console.error("Fatal:", err);
    process.exit(1);
});
