export type OrderType = "LIMIT" | "MARKET" | "IOC" | "FOK" | "POST_ONLY";

export interface Order {
    orderId: string,
    quantity: number;
    price: number;
    side: Side;
    userId: string;
    filled: number,
    orderType?: OrderType;
}

export enum Side {
    BUY = "BUY",
    SELL = "SELL"
}

export interface Trade {
    buyOrderId: string;
    sellOrderId: string;
    price: number;
    quantity: number;
}

export class orderBook {
    asks: Order[] = [];
    bids: Order[] = [];
    baseAsset: string; // in SOL_USDC , SOL is the base
    quoteAsset: string;
    lastTrade: number | 0;
    currentPrice: number | 0;
    depthSequence: number;

    constructor(baseAsset: string, asks: Order[], bids: Order[], lastTrade: number, currentPrice: number, quoteAsset = "USDC", depthSequence = 0) {
        this.baseAsset = baseAsset;
        this.quoteAsset = quoteAsset;
        this.asks = asks;
        this.bids = bids;
        this.lastTrade = lastTrade;
        this.currentPrice = currentPrice;
        this.depthSequence = depthSequence;
    }

    getTicker() {
        return `${this.baseAsset}_${this.quoteAsset}`;
    }

    private logBookSide(label: string, orders: Order[]) {
        console.log(`  ${label} (top 5):`, orders.slice(0, 5).map((order) => ({
            orderId: order.orderId,
            price: order.price,
            quantity: order.quantity,
            filled: order.filled,
            remaining: order.quantity - order.filled,
        })));
    }

    private logMatchingSide(order: Order, stage: "before" | "after") {
        const isBuy = order.side === "BUY";
        const label = isBuy ? "ASKS (sell orders)" : "BIDS (buy orders)";
        const orders = isBuy ? this.asks : this.bids;

        console.log(`[ORDERBOOK][${order.orderId}] ${stage} match: ${label}`);
        this.logBookSide(label, orders);
        console.log("");
    }

    createOrder(order: Order): { fills: any[]; executed: number; rejectedReason?: string } {
        const EPSILON = 1e-9;
        const orderType: OrderType = order.orderType ?? "LIMIT";

        if (orderType === "POST_ONLY") {
            const bestOpposite = order.side === "BUY" ? this.asks[0] : this.bids[0];
            if (bestOpposite && (order.side === "BUY" ? order.price >= bestOpposite.price : order.price <= bestOpposite.price)) {
                return { fills: [], executed: 0, rejectedReason: "POST_ONLY_WOULD_TAKE" };
            }
        }

        if (orderType === "FOK") {
            const bookSide = order.side === "BUY" ? this.asks : this.bids;
            let availableQty = 0;
            for (const resting of bookSide) {
                if (resting.userId === order.userId) continue;
                if (order.side === "BUY" ? resting.price > order.price : resting.price < order.price) break;
                availableQty += Math.max(0, resting.quantity - resting.filled);
                if (availableQty >= order.quantity - EPSILON) break;
            }
            if (availableQty < order.quantity - EPSILON) {
                return { fills: [], executed: 0, rejectedReason: "FOK_INSUFFICIENT_LIQUIDITY" };
            }
        }

        const shouldRest = orderType === "LIMIT" || orderType === "POST_ONLY";

        if (order.side === "BUY") {
            this.logMatchingSide(order, "before");
            const { fills, executed } = orderType === "POST_ONLY" ? { fills: [], executed: 0 } : this.matchBuys(order);
            order.filled = executed;
            this.logMatchingSide(order, "after");

            if (order.quantity - executed <= EPSILON || !shouldRest) {
                console.log("[ORDERBOOK][CREATE_ORDER] Completed", {
                    orderId: order.orderId,
                    orderType,
                    executed,
                    fillCount: fills.length,
                });
                return { fills, executed };
            }

            console.log("[ORDERBOOK][CREATE_ORDER] Resting on bids", {
                orderId: order.orderId,
                executed,
                remaining: order.quantity - executed,
            });
            this.bids.push(order);
            this.bids.sort((a, b) => b.price - a.price);
            return { fills, executed };
        }
        else if (order.side === "SELL") {
            this.logMatchingSide(order, "before");
            const { fills, executed } = orderType === "POST_ONLY" ? { fills: [], executed: 0 } : this.matchSells(order);
            order.filled = executed;
            this.logMatchingSide(order, "after");

            if (order.quantity - executed <= EPSILON || !shouldRest) {
                console.log("[ORDERBOOK][CREATE_ORDER] Completed", {
                    orderId: order.orderId,
                    orderType,
                    executed,
                    fillCount: fills.length,
                });
                return { fills, executed };
            }

            console.log("[ORDERBOOK][CREATE_ORDER] Resting on asks", {
                orderId: order.orderId,
                executed,
                remaining: order.quantity - executed,
            });
            this.asks.push(order);
            this.asks.sort((a, b) => a.price - b.price);
            return { fills, executed };
        }
        throw new Error(`Unsupported order side: ${String(order.side)}`);
    }

    matchBuys(order: Order) {
        let { userId, quantity, price, side, filled, orderId } = order;
        let executed = 0;
        let fills = [];
        let touchedCount = 0;
        let remainingToExecute = quantity - filled;

        const isMarket = order.orderType === "MARKET";
        for (let i = 0; i < this.asks.length; i++) {
            let ask = this.asks[i]!;

            if (!isMarket && ask.price > price) {
                break;
            }
            if (executed >= remainingToExecute - 1e-9) {
                break;
            }
            // Self-Trade Prevention (STP): never match a user against their own resting order.
            if (ask.userId === userId) {
                touchedCount++;
                continue;
            }

            const remainingAskQuantity = ask.quantity - ask.filled;
            if (remainingAskQuantity > 0) {
                let filledQty = Math.min(remainingToExecute - executed, remainingAskQuantity);
                executed += filledQty;
                ask.filled += filledQty;
                this.currentPrice = ask.price;
                touchedCount++;
                fills.push({
                    price: ask.price,
                    quantity: filledQty,
                    tradeId: this.lastTrade++,
                    otherUserId: ask.userId,
                    marketOrderId: ask.orderId,
                    otherOrderQuantity: ask.quantity,
                    otherOrderFilled: ask.filled,
                    otherOrderPrice: ask.price,
                    otherOrderSide: ask.side,
                })
            }
        }

        for (let i = 0; i < touchedCount; i++) {
            let ask = this.asks[i]!;
            if (ask.quantity - ask.filled <= 1e-9) {
                this.asks.splice(i, 1);
                i--;
                touchedCount--;
            }
        }

        return { fills, executed }
    }

    matchSells(order: Order) {
        let { userId, quantity, price, side, filled, orderId } = order;
        let executed = 0;
        let fills = [];
        let touchedCount = 0;
        let remainingToExecute = quantity - filled;

        const isMarket = order.orderType === "MARKET";
        for (let i = 0; i < this.bids.length; i++) {
            let bid = this.bids[i]!;
            if (!isMarket && price > bid?.price) {
                break;
            }
            if (executed >= remainingToExecute - 1e-9) {
                break;
            }
            // Self-Trade Prevention (STP): never match a user against their own resting order.
            if (bid.userId === userId) {
                touchedCount++;
                continue;
            }

            const remainingBidQuantity = bid.quantity - bid.filled;
            if (remainingBidQuantity > 0) {
                let filledQty = Math.min(remainingToExecute - executed, remainingBidQuantity);
                executed += filledQty;
                bid.filled += filledQty;
                this.currentPrice = bid.price;
                touchedCount++;

                fills.push({
                    price: bid?.price,
                    quantity: filledQty,
                    tradeId: this.lastTrade++,
                    otherUserId: bid?.userId,
                    marketOrderId: bid?.orderId,
                    otherOrderQuantity: bid?.quantity,
                    otherOrderFilled: bid?.filled,
                    otherOrderPrice: bid?.price,
                    otherOrderSide: bid?.side,
                })

            }
        }

        for (let i = 0; i < touchedCount; i++) {
            let bid = this.bids[i];
            if (bid && bid.quantity - bid.filled <= 1e-9) {
                this.bids.splice(i, 1);
                i--;
                touchedCount--;
            }
        }

        return {
            fills,
            executed,
        }
    }

    cancelBid(order: Order) {
        const index = this.bids.findIndex((b) => b.orderId == order.orderId);
        if (index != -1) {
            const price = this.bids[index]!.price;
            this.bids.splice(index, 1);
            return price;
        }
    }

    cancelAsk(order: Order) {
        const index = this.asks.findIndex((a) => a.orderId == order.orderId);
        if (index != -1) {
            const price = this.asks[index]!.price;
            this.asks.splice(index, 1);
            return price;
        }
    }

    getOpenOrders(userId: string): Order[] {
        return [
            ...this.asks.filter((x) => x.userId === userId),
            ...this.bids.filter((x) => x.userId === userId),
        ];
    }

    getDepth() {
        const aggregateLevels = (orders: Order[]) => {
            const levels = new Map<number, number>();
            for (const order of orders) {
                const remaining = order.quantity - order.filled;
                if (remaining > 0) {
                    levels.set(order.price, (levels.get(order.price) ?? 0) + remaining);
                }
            }
            return Array.from(levels, ([price, quantity]) => ({ price, quantity }));
        };

        return {
            bids: aggregateLevels(this.bids).sort((a, b) => b.price - a.price),
            asks: aggregateLevels(this.asks).sort((a, b) => a.price - b.price),
        };
    }

}