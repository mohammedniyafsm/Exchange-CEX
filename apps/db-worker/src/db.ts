import { prisma } from "@repo/db";
import { saveTradeToTimescale } from "./TimescaleDB/timescaleClient.js";

export async function DBQuery(data: any) {
    switch (data.type) {
        case "ORDER_ADDED": {
            try {
                const res = await prisma.order.upsert({
                    where: { id: data.data.orderId },
                    update: {
                        filled: Number(data.data.filled),
                        status: data.data.status,
                    },
                    create: {
                        id: data.data.orderId,
                        userId: data.data.userId,
                        market: data.data.market,          
                        side: data.data.side,
                        price: Number(data.data.price),
                        quantity: Number(data.data.quantity),
                        filled: Number(data.data.filled),
                        status: data.data.status,
                    },
                });
                console.log(res);
                // console.log("order saved to db:", data.data.orderId);
            } catch (error) {
                console.error("Error while saving Order", error);
            }
            break;
        }

        case "TRADE_ADDED": {
            try {
                try {
                    await saveTradeToTimescale(data.data);
                } catch (error) {
                    console.error("Error while saving Trade to TimescaleDB", error);
                }

                const deterministicTradeId = `${data.data.market}:${Number(data.data.tradeId)}`;
                const res = await prisma.trade.upsert({
                    where: { id: deterministicTradeId },
                    update: {},
                    create: {
                        id: deterministicTradeId,
                        tradeId: Number(data.data.tradeId),
                        market: data.data.market,
                        price: Number(data.data.price),
                        quantity: Number(data.data.quantity),
                        buyOrderId: data.data.buyOrderId,
                        sellOrderId: data.data.sellOrderId,
                        buyUserId: data.data.buyUserId,
                        sellUserId: data.data.sellUserId,
                        createdAt: new Date(data.data.timestamp),
                    }
                });
                console.log(res)
                // console.log("trade saved to db:", data.data.tradeId);
            } catch (error) {
                console.error("Error while saving Trade", error);
            }
            break;
        }

        case "BALANCE_UPDATED": {
            try {
                const res = await prisma.balance.upsert({
                    where: {
                        userId_asset: {
                            userId: data.data.userId,
                            asset: data.data.asset,
                        },
                    },
                    update: {
                        available: Number(data.data.available),
                        locked: Number(data.data.locked),
                    },
                    create: {
                        userId: data.data.userId,
                        asset: data.data.asset,
                        available: Number(data.data.available),
                        locked: Number(data.data.locked),
                    },
                });
                console.log(res);
            } catch (error) {
                console.error("Error while saving Balance", error);
            }
            break;
        }

        default:
            console.log("Unknown message type:", data.type);
            break;
    }
}