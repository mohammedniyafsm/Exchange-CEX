import { mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { prisma } from "@repo/db";
import { RedisManager } from "../redis/redis.js";
import { orderBook, type Order, type Side } from "./orderbook.js";
import { randomUUID } from "crypto";
import type { OrderMessage } from "../index.js";
import { WriteAheadLog, type WalEntry } from "../wal/wal.js";


type UserBalance = {
    [key: string]: {
        available: number,
        locked: number,
    }
}

type OnAvailableChange = (userId: string, asset: string, newAvailable: number) => void;


export class MatchEngine {
    private orderBooks: any = [];
    private balance: Map<string, UserBalance> = new Map();
    private hasSnapshot = false;
    private walSeq = 0;
    private lastStreamId = "";
    private isReplaying = false;
    private readonly appliedStreamIds: Set<string>;
    private readonly depthStreamId = randomUUID();
    private readonly snapshotPath = resolve(process.env.SNAPSHOT_PATH ?? "./snapshot.json");
    private readonly walPath = resolve(process.env.WAL_PATH ?? resolve(dirname(this.snapshotPath), "wal.jsonl"));
    private readonly wal: WriteAheadLog;

    private static readonly MUTATING_TYPES = new Set([
        "CREATE_ORDER",
        "CANCEL_ORDER",
        "CLAIM_BALANCE",
        "DEPOSIT",
        "WITHDRAW",
    ]);

    static async create() {
        const engine = new MatchEngine();
        if (!engine.hasSnapshot) {
            await Promise.all([
                engine.loadBalancesFromDb(),
                engine.loadOpenOrdersFromDb(),
            ]);
            engine.saveSnapshot();
        }
        engine.replayWal();
        return engine;
    }

    constructor() {
        let snapshot = null;
        try {
            snapshot = readFileSync(this.snapshotPath);
        } catch (error) {
            console.log("No snapshot found, starting fresh");
        }

        if (snapshot) {
            this.hasSnapshot = true;
            const snapShotJson = JSON.parse(snapshot.toString());
            this.walSeq = typeof snapShotJson.walSeq === "number" ? snapShotJson.walSeq : 0;
            this.lastStreamId = typeof snapShotJson.lastStreamId === "string" ? snapShotJson.lastStreamId : "";
            this.orderBooks = snapShotJson.orderbooks.map((o: any) =>
                new orderBook(o.baseAsset, o.asks, o.bids, o.lastTradeId, o.currentPrice, o.quoteAsset ?? "USDC", o.depthSequence ?? 0)
            );
            this.balance = new Map(snapShotJson.balances);
        } else {
            this.orderBooks = [new orderBook("SOL", [], [], 0, 0)];
        }

        this.wal = new WriteAheadLog(this.walPath, this.walSeq);
        this.appliedStreamIds = this.wal.getAllStreamIds();
    }

    isMutatingMessage(type: string): boolean {
        return MatchEngine.MUTATING_TYPES.has(type);
    }

    hasAppliedStream(streamId: string): boolean {
        return this.appliedStreamIds.has(streamId) || (this.lastStreamId !== "" && streamId === this.lastStreamId);
    }

    appendToWal(streamId: string, clientId: string, message: { type: string; data: any }): WalEntry {
        const normalizedMessage = message.type === "CREATE_ORDER"
            ? {
                ...message,
                data: {
                    ...message.data,
                    orderId: message.data?.orderId ?? randomUUID(),
                },
            }
            : message;
        const entry = this.wal.append({
            streamId,
            orderId: normalizedMessage.data?.orderId,
            timestamp: Date.now(),
            clientId,
            message: normalizedMessage,
        });
        this.appliedStreamIds.add(streamId);
        return entry;
    }

    commitWalProgress(seq: number, streamId: string) {
        if (seq > this.walSeq) {
            this.walSeq = seq;
        }
        if (streamId) {
            this.lastStreamId = streamId;
            this.appliedStreamIds.add(streamId);
        }
        this.saveSnapshot();
    }

    private replayWal() {
        const pending = this.wal.readAfter(this.walSeq);
        if (pending.length === 0) return;

        console.log(`[ENGINE][WAL] Replaying ${pending.length} uncommitted WAL entries after seq=${this.walSeq}`);
        this.isReplaying = true;
        try {
            for (const entry of pending) {
                try {
                    this.process({ clientId: entry.clientId, message: entry.message });
                } catch (error) {
                    console.error(`[ENGINE][WAL] Replay error at seq=${entry.seq}`, error);
                }
                this.walSeq = entry.seq;
                if (entry.streamId) {
                    this.lastStreamId = entry.streamId;
                    this.appliedStreamIds.add(entry.streamId);
                }
            }
        } finally {
            this.isReplaying = false;
        }
        this.saveSnapshot();
    }

    private async loadBalancesFromDb() {
        const balances = await prisma.balance.findMany();
        console.log("user balances", balances)
        for (const balance of balances) {
            const userBalance: UserBalance = this.balance.get(balance.userId) ?? {};
            userBalance[balance.asset] = {
                available: balance.available,
                locked: balance.locked,
            };
            this.balance.set(balance.userId, userBalance);
        }
    }

    private async loadOpenOrdersFromDb() {
        const orders = await prisma.order.findMany({
            where: { status: { in: ["OPEN", "PARTIALLY_FILLED"] } },
            orderBy: { createdAt: "asc" },
        });

        for (const savedOrder of orders) {
            const [baseAsset, quoteAsset] = savedOrder.market.split("_");
            if (!baseAsset || !quoteAsset) {
                throw new Error(`Invalid market in saved order ${savedOrder.id}: ${savedOrder.market}`);
            }

            let book = this.orderBooks.find((candidate: any) => candidate.getTicker() === savedOrder.market);
            if (!book) {
                book = new orderBook(baseAsset, [], [], 0, 0, quoteAsset);
                this.orderBooks.push(book);
            }

            const order: Order = {
                orderId: savedOrder.id,
                userId: savedOrder.userId,
                side: savedOrder.side as Side,
                price: savedOrder.price,
                quantity: savedOrder.quantity,
                filled: savedOrder.filled,
            };
            (order.side === "BUY" ? book.bids : book.asks).push(order);
        }

        for (const book of this.orderBooks) {
            book.bids.sort((a: Order, b: Order) => b.price - a.price);
            book.asks.sort((a: Order, b: Order) => a.price - b.price);
        }
    }

    process({ clientId, message }: { clientId: string; message: any }) {
        switch (message.type) {

            case "CREATE_ORDER":
                try {
                    const { userId, price, quantity, side, market, orderId }: OrderMessage = message.data;
                    console.log("[ENGINE][CREATE_ORDER] Received", {
                        userId,
                        market,
                        side,
                        price: Number(price),
                        quantity: Number(quantity),
                    });

                    const { executed, fills, orderId: createdOrderId } = this.createOrder({ userId, price, quantity, market, side, ...(orderId ? { orderId } : {}) });
                    console.log("[ENGINE][CREATE_ORDER] Result", {
                        orderId: createdOrderId,
                        executed,
                        remaining: Number(quantity) - executed,
                        fillCount: fills.length,
                    });
                    console.log("\n");
                    if (!this.isReplaying) {
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "ORDER_PLACED",
                            payload: {
                                orderId: createdOrderId,
                                executed,
                                fills
                            }
                        });
                    }
                } catch (error) {
                    console.error("[ENGINE][CREATE_ORDER] Failed", error);
                    console.log("");
                    if (!this.isReplaying) {
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "ORDER_REJECTED",
                            payload: {
                                message: error instanceof Error ? error.message : "Order rejected"
                            }
                        });
                    }
                }
                break;

            case "CANCEL_ORDER":
                try {
                    const { orderId, market: cancelMarket } = message.data;
                    const cancelOrderbook = this.orderBooks.find(
                        (o: any) => o.getTicker() === cancelMarket,
                    );

                    if (!cancelOrderbook) {
                        console.log("from cancel order");
                        throw new Error("No orderbook found");
                    }

                    const order =
                        cancelOrderbook.asks.find((o: any) => o.orderId === orderId) ||
                        cancelOrderbook.bids.find((o: any) => o.orderId === orderId);

                    if (!order) {
                        console.log("from cancel order 2 ");
                        throw new Error("No order found");
                    }

                    const quoteAsset = cancelOrderbook.quoteAsset;
                    const baseAsset = cancelOrderbook.baseAsset;

                    if (order.side === "BUY") {
                        const price = cancelOrderbook.cancelBid(order);
                        const leftQuantity = (order.quantity - order.filled) * price;
                        this.ensureBalance(order.userId, quoteAsset);
                        this.balance.get(order.userId)![quoteAsset]!.available +=
                            leftQuantity;
                        this.balance.get(order.userId)![quoteAsset]!.locked -=
                            leftQuantity;
                    } else {
                        const price = cancelOrderbook.cancelAsk(order);
                        const leftQuantity = order.quantity - order.filled;
                        this.ensureBalance(order.userId, baseAsset);
                        this.balance.get(order.userId)![baseAsset]!.available +=
                            leftQuantity;
                        this.balance.get(order.userId)![baseAsset]!.locked -= leftQuantity;
                    }
                    if (!this.isReplaying) {
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "ORDER_CANCELLED",
                            payload: {
                                orderId,
                                executedQty: order.filled,
                                remainingQty: order.quantity - order.filled,
                            },
                        });
                        this.pushBalancesToDb([order.userId]);
                        this.pushOrderToDb({
                            orderId: order.orderId,
                            userId: order.userId,
                            market: cancelMarket,
                            side: order.side,
                            price: order.price,
                            quantity: order.quantity,
                            filled: order.filled,
                            status: "CANCELLED",
                        });
                        this.publishDepth(cancelOrderbook);
                        this.saveSnapshot();
                    }
                } catch (error) {
                    console.error("Error while cancelling order:", error);
                    if (!this.isReplaying) {
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "ORDER_CANCEL_FAILED",
                            payload: { message: error instanceof Error ? error.message : "Unable to cancel order" },
                        });
                    }
                }
                break;

            case "GET_BALANCES":
                this.ensureBalance(message.data.userId, "SOL");
                this.ensureBalance(message.data.userId, "USDC");
                RedisManager.getInstance().sendResult(clientId, {
                    type: "BALANCES",
                    payload: this.getBalancesPayload(message.data.userId),
                });
                break;

            case "GET_DEPTH": {
                const market = message.data.market;
                const depthOrderbook = this.orderBooks.find(
                    (book: any) => book.getTicker() === market,
                );

                if (!depthOrderbook) {
                    RedisManager.getInstance().sendResult(clientId, {
                        type: "DEPTH_NOT_FOUND",
                        payload: { market },
                    });
                    break;
                }

                RedisManager.getInstance().sendResult(clientId, {
                    type: "DEPTH",
                    payload: {
                        market,
                        streamId: this.depthStreamId,
                        sequence: depthOrderbook.depthSequence,
                        ...depthOrderbook.getDepth(),
                    },
                });
                break;
            }

            case "CLAIM_BALANCE":
                try {
                    this.claimBalance(
                        message.data.userId,
                        message.data.asset,
                        Number(message.data.amount),
                    );
                    if (!this.isReplaying) {
                        this.pushBalancesToDb([message.data.userId]);
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "BALANCES",
                            payload: this.getBalancesPayload(message.data.userId),
                        });
                    }
                } catch (e) {
                    console.log(e);
                    if (!this.isReplaying) {
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "BALANCES",
                            payload: { balances: [] },
                        });
                    }
                }
                break;

            case "DEPOSIT":
                try {
                    const { userId, asset, amount } = message.data;
                    this.deposit(userId, asset, amount);
                    if (!this.isReplaying) {
                        this.pushBalancesToDb([userId]);
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "DEPOSIT_COMPLETED",
                            payload: { userId, asset, amount: Number(amount) },
                        });
                    }
                } catch (error) {
                    if (!this.isReplaying) {
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "DEPOSIT_FAILED",
                            payload: { message: error instanceof Error ? error.message : "Deposit failed" },
                        });
                    }
                }
                break;

            case "GET_OPEN_ORDERS":
                try {
                    const openOrderbook = this.orderBooks.find(
                        (o: any) => o.getTicker() === message.data.market,
                    );
                    const openOrders =
                        openOrderbook?.getOpenOrders(message.data.userId) ?? [];
                    void RedisManager.getInstance().sendResult(clientId, {
                        type: "OPEN_ORDERS",
                        payload: openOrders.map((o: any) => ({
                            orderId: o.orderId,
                            executedQty: o.filled,
                            price: o.price.toString(),
                            quantity: o.quantity.toString(),
                            side: o.side,
                            userId: o.userId,
                        })),
                    });
                } catch (e) {
                    console.log(e);
                    void RedisManager.getInstance().sendResult(clientId, {
                        type: "OPEN_ORDERS",
                        payload: [],
                    });
                }
                break;

            case "WITHDRAW":
                try {
                    const { userId, asset, amount } = message.data;
                    this.withdraw(userId, asset, amount);
                    if (!this.isReplaying) {
                        this.pushBalancesToDb([userId]);
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "WITHDRAW_COMPLETED",
                            payload: { userId, asset, amount: Number(amount) },
                        });
                    }
                } catch (error) {
                    if (!this.isReplaying) {
                        void RedisManager.getInstance().sendResult(clientId, {
                            type: "WITHDRAW_FAILED",
                            payload: { message: error instanceof Error ? error.message : "Withdrawal failed" },
                        });
                    }
                }
                break;

            default:
                console.warn("[ENGINE] Unknown message type:", message.type);
                if (!this.isReplaying && clientId) {
                    void RedisManager.getInstance().sendResult(clientId, {
                        type: "UNKNOWN_MESSAGE_TYPE",
                        payload: { message: `Unsupported message type: ${String(message.type)}` },
                    });
                }
                break;
        }
    }

    createOrder({ userId, price, quantity, market, side, orderId: providedOrderId }: OrderMessage & { orderId?: string }) {
        const numericPrice = Number(price);
        const numericQuantity = Number(quantity);
        if (!Number.isFinite(numericPrice) || numericPrice <= 0 || !Number.isFinite(numericQuantity) || numericQuantity <= 0) {
            throw new Error("Order price and quantity must be positive finite numbers");
        }

        const orderbook = this.orderBooks.find((o: any) => o.getTicker() === market);
        const baseAsset = market.split("_")[0]!;
        const quoteAsset = market.split("_")[1]!;
        if (!orderbook) {
            throw new Error("No orderbook found");
        }

        const orderId = providedOrderId ?? randomUUID();
        const order: Order = {
            orderId,
            quantity: numericQuantity,
            price: numericPrice,
            side,
            userId,
            filled: 0,
        };

        console.log("[ENGINE][CREATE_ORDER] Funds locked", {
            orderId,
            amount: side === "BUY" ? numericPrice * numericQuantity : numericQuantity,
            asset: side === "BUY" ? quoteAsset : baseAsset,
        });
        this.checkAndUpdateFund(userId, baseAsset, quoteAsset, numericPrice, numericQuantity, side);

        let fills: any[];
        let executed: number;
        try {
            console.log(`[ENGINE][CREATE_ORDER] Matching ${side} ${orderId}`);
            const matchResult = orderbook.createOrder(order);
            fills = matchResult.fills;
            executed = matchResult.executed;
        } catch (error) {
            // Roll back locked funds if matching fails before settlement.
            const userBalance = this.balance.get(userId);
            if (userBalance) {
                if (side === "BUY" && userBalance[quoteAsset]) {
                    const lockedAmount = numericPrice * numericQuantity;
                    userBalance[quoteAsset].available += lockedAmount;
                    userBalance[quoteAsset].locked -= lockedAmount;
                } else if (side === "SELL" && userBalance[baseAsset]) {
                    userBalance[baseAsset].available += numericQuantity;
                    userBalance[baseAsset].locked -= numericQuantity;
                }
            }
            throw error;
        }

        this.updateFunds(userId, baseAsset, quoteAsset, side, fills, executed);
        this.refundBuyPriceDifference(userId, quoteAsset, numericPrice, executed, fills);

        if (!this.isReplaying) {
            // Publish the latest balances for the incoming user and every matched counterparty.
            this.pushBalancesToDb([
                userId,
                ...fills.map((fill: any) => fill.otherUserId),
            ]);

            for (const fill of fills) {
                const { marketOrderId, otherUserId, otherOrderSide, otherOrderPrice, otherOrderQuantity, otherOrderFilled } = fill;

                this.pushOrderToDb({
                    orderId: marketOrderId,
                    userId: otherUserId,
                    market,
                    side: otherOrderSide,
                    price: otherOrderPrice,
                    quantity: otherOrderQuantity,
                    filled: otherOrderFilled,
                });
            }

            this.pushOrderToDb({
                orderId: order.orderId,
                userId,
                market,
                side,
                price: numericPrice,
                quantity: numericQuantity,
                filled: executed,
            });

            this.createDbTrades(fills, market, userId, order.orderId, side);
            this.publishDepth(orderbook);
            this.saveSnapshot();
        }

        return { executed, fills, orderId: order.orderId };
    }

    // Validate available funds and move the order amount into locked balance.
    checkAndUpdateFund(userId: string, baseAsset: string, quoteAsset: string, price: number, quantity: number, side: Side) {
        let userBalance = this.balance.get(userId);
        if (!userBalance) {
            throw new Error("User balance not found");
        }

        if (side === "BUY") {
            const quoteBalance = userBalance[quoteAsset];
            if (!quoteBalance) {
                throw new Error(`Asset balance not found: ${quoteAsset}`);
            }
            if (quoteBalance.available < Number(price) * Number(quantity)) {
                throw new Error("Insufficient balance");
            }
            quoteBalance.available -= Number(quantity) * Number(price);
            quoteBalance.locked += Number(quantity) * Number(price);
            if (!this.isReplaying) {
                this.pushBalancesToDb([userId]);
            }
        } else {
            const baseBalance = userBalance[baseAsset];
            if (!baseBalance) {
                throw new Error(`Asset balance not found: ${baseAsset}`);
            }
            if (baseBalance.available < Number(quantity)) {
                throw new Error("Insufficient funds");
            }
            baseBalance.available -= Number(quantity);
            baseBalance.locked += Number(quantity);
            if (!this.isReplaying) {
                this.pushBalancesToDb([userId]);
            }
        }
    }

    // Settle every fill by moving assets between the two matched users.
    updateFunds(userId: string, baseAsset: string, quoteAsset: string, side: string, fills: any[], executed: number) {
        for (const fill of fills) {
            this.ensureBalance(userId, baseAsset);
            this.ensureBalance(userId, quoteAsset);
            this.ensureBalance(fill.otherUserId, baseAsset);
            this.ensureBalance(fill.otherUserId, quoteAsset);

            const userBal = this.balance.get(userId)!;
            const otherBal = this.balance.get(fill.otherUserId)!;

            if (side === "BUY") {
                otherBal[quoteAsset]!.available += fill.price * fill.quantity;
                userBal[baseAsset]!.available += fill.quantity;
                otherBal[baseAsset]!.locked -= fill.quantity;
                userBal[quoteAsset]!.locked -= fill.price * fill.quantity;
            } else if (side === "SELL") {
                otherBal[baseAsset]!.available += fill.quantity;
                userBal[quoteAsset]!.available += fill.quantity * fill.price;
                otherBal[quoteAsset]!.locked -= fill.price * fill.quantity;
                userBal[baseAsset]!.locked -= fill.quantity;
            }
        }
    }

    // Refund Amount in case user get order less than he made buy request
    private refundBuyPriceDifference(
        userId: string,
        quoteAsset: string,
        orderPrice: number,
        executed: number,
        fills: any[],
    ) {
        if (executed <= 0 || fills.length === 0) return;

        const reservedForExecuted = Number(orderPrice) * executed;
        const actualExecutionCost = fills.reduce(
            (total, fill) => total + Number(fill.price) * Number(fill.quantity),
            0,
        );
        const refund = reservedForExecuted - actualExecutionCost;

        if (refund <= 0) return;

        const quoteBalance = this.balance.get(userId)?.[quoteAsset];
        if (!quoteBalance) {
            throw new Error(`Asset balance not found: ${quoteAsset}`);
        }

        quoteBalance.available += refund;
        quoteBalance.locked -= refund;

        console.log("[ENGINE][CREATE_ORDER] Refunded unused BUY price difference", {
            userId,
            asset: quoteAsset,
            refund,
        });
    }

    // Push Updated Balance to the Database (finding user balance pass to db_proccessor queue)
    pushBalancesToDb(userIds: string[]) {
        const uniqueUserIds = new Set(userIds);

        for (const userId of uniqueUserIds) {
            const userBalance = this.balance.get(userId);
            if (!userBalance) continue;

            for (const [asset, balance] of Object.entries(userBalance)) {
                RedisManager.getInstance().pushMessage({
                    type: "BALANCE_UPDATED",
                    data: {
                        userId,
                        asset,
                        available: balance.available,
                        locked: balance.locked,
                        timestamp: Date.now(),
                    },
                });
            }
        }
    }

    // Update  orders  to DB 
    pushOrderToDb({
        orderId,
        userId,
        market,
        side,
        price,
        quantity,
        filled,
        status,
    }: {
        orderId: string;
        userId: string;
        market: string;
        side: Side;
        price: number;
        quantity: number;
        filled: number;
        status?: "OPEN" | "PARTIALLY_FILLED" | "FILLED" | "CANCELLED";
    }) {
        RedisManager.getInstance().pushMessage({
            type: "ORDER_ADDED",
            data: {
                orderId,
                userId,
                market,
                side,
                price,
                quantity,
                filled,
                status: status ?? (filled === 0 ? "OPEN" : filled < quantity ? "PARTIALLY_FILLED" : "FILLED"),
                timestamp: Date.now(),
            }
        });
    }

    //create Trade match in DB
    createDbTrades(fills: any, market: string, userId: string, orderId: string, side: Side) {
        const isBuy = side === "BUY";
        fills.forEach((fill: any) => {
            const timestamp = Date.now();
            RedisManager.getInstance().pushMessage({
                type: "TRADE_ADDED",
                data: {
                    tradeId: fill.tradeId,
                    market,
                    price: fill.price,
                    quantity: fill.quantity,
                    buyOrderId: isBuy ? orderId : fill.marketOrderId,
                    sellOrderId: isBuy ? fill.marketOrderId : orderId,
                    buyUserId: isBuy ? userId : fill.otherUserId,
                    sellUserId: isBuy ? fill.otherUserId : userId,
                    timestamp,
                }
            });
            void RedisManager.getInstance().publishTrade(market, {
                type: "TRADE_UPDATE",
                id: Number(fill.tradeId),
                market,
                t: timestamp,
                price: Number(fill.price),
                quantity: Number(fill.quantity),
                side,
            }).catch((error) => console.error("Failed to publish trade update", error));
        });
    }

    deposit(userId: string, asset: string, amount: number) {
        this.validateWalletInput(userId, asset, amount);
        const userBalance = this.balance.get(userId) ?? {};
        const assetBalance = userBalance[asset] ?? { available: 0, locked: 0 };
        assetBalance.available += Number(amount);
        userBalance[asset] = assetBalance;
        this.balance.set(userId, userBalance);
        this.saveSnapshot();
    }

    withdraw(userId: string, asset: string, amount: number) {
        this.validateWalletInput(userId, asset, amount);
        const assetBalance = this.balance.get(userId)?.[asset];
        if (!assetBalance || assetBalance.available < Number(amount)) {
            throw new Error("Insufficient available balance");
        }
        assetBalance.available -= Number(amount);
        this.saveSnapshot();
    }

    private validateWalletInput(userId: string, asset: string, amount: number) {
        if (!userId || !asset || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            throw new Error("userId, asset, and a positive amount are required");
        }
    }

    saveSnapshot() {
        if (this.isReplaying) return;
        const snapshot = {
            walSeq: this.walSeq,
            lastStreamId: this.lastStreamId,
            orderbooks: this.orderBooks.map((o: any) => ({
                baseAsset: o.baseAsset,
                quoteAsset: o.quoteAsset,
                depthSequence: o.depthSequence,
                bids: o.bids,
                asks: o.asks,
                lastTradeId: o.lastTrade,
                currentPrice: o.currentPrice,
            })),
            balances: Array.from(this.balance.entries()),
        };
        mkdirSync(dirname(this.snapshotPath), { recursive: true });
        const temporaryPath = `${this.snapshotPath}.${process.pid}.tmp`;
        writeFileSync(temporaryPath, JSON.stringify(snapshot));
        renameSync(temporaryPath, this.snapshotPath);
    }

    private publishDepth(book: orderBook) {
        book.depthSequence += 1;
        const payload = {
            type: "DEPTH_UPDATE",
            market: book.getTicker(),
            streamId: this.depthStreamId,
            sequence: book.depthSequence,
            ...book.getDepth(),
        };
        const channel = `market:depth:${book.getTicker()}`;
        void RedisManager.getInstance().publishDepth(book.getTicker(), payload)
            .then((subscriberCount) => {
                console.log("[ENGINE][DEPTH] Published", {
                    channel,
                    subscriberCount,
                    payload,
                });
            })
            .catch((error) => console.error("Failed to publish depth update", error));
    }

    claimBalance(userId: string, asset: string, amount: number) {
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new Error("Amount must be positive");
        }
        this.ensureBalance(userId, asset);
        this.balance.get(userId)![asset]!.available += amount;
        this.saveSnapshot();
    }

    private static TEST_USERS = new Set(["1", "2", "5"]);

    ensureBalance(userId: string, currency: string) {
        if (!this.balance.has(userId)) {
            this.balance.set(userId, {});
        }

        if (!this.balance.get(userId)![currency]) {
            const available = MatchEngine.TEST_USERS.has(userId) ? 100_000_000 : 0;
            this.balance.get(userId)![currency] = { available, locked: 0 };
        }
    }

    getBalancesPayload(userId: string) {
        const userBalance = this.balance.get(userId) ?? {};
        const balances = Object.entries(userBalance).map(([asset, b]) => ({
            asset,
            available: b.available.toString(),
            locked: b.locked.toString(),
        }));
        return { balances };
    }

}
