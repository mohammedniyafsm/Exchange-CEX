import "dotenv/config";
import { RedisManager } from "./redis/redis.js";
import { MatchEngine } from "./trade/engine.js";
import type { Side } from "./trade/orderbook.js";

export interface OrderMessage {
    orderId?: string,
    userId: string,
    market: string,
    side: Side,
    quantity: number,
    price: number
}

interface Result {
    clientId: string,
    message: {
        type: string
        data: OrderMessage
    }
}

async function handleStreamItem(engine: MatchEngine, streamId: string, element: string) {
    const redis = RedisManager.getInstance();
    if (engine.hasAppliedStream(streamId)) {
        await redis.ackOrder(streamId);
        return;
    }

    const { clientId, message }: Result = JSON.parse(element);
    if (engine.isMutatingMessage(message.type)) {
        const walEntry = engine.appendToWal(streamId, clientId, message);
        engine.process({ clientId, message: walEntry.message });
        engine.commitWalProgress(walEntry.seq, streamId);
    } else {
        engine.process({ clientId, message });
    }
    await redis.ackOrder(streamId);
}

async function main() {
    const engine = await MatchEngine.create();
    const redis = RedisManager.getInstance();

    console.log("Engine consumer started, recovering pending stream items...");
    while (true) {
        const pending = await redis.getPendingOrders();
        if (pending.length === 0) break;
        for (const item of pending) {
            await handleStreamItem(engine, item.streamId, item.element);
        }
    }

    console.log("Engine consumer waiting for orders on Redis Stream...");
    while (true) {
        const item = await redis.getNextOrder();
        if (!item) continue;
        await handleStreamItem(engine, item.streamId, item.element);
    }
}

main();


