import { createClient, type RedisClientType } from "redis";

const ORDERS_STREAM = process.env.ORDERS_STREAM || "orders:stream";
const ORDERS_GROUP = process.env.ORDERS_CONSUMER_GROUP || "engine-group";
const ORDERS_CONSUMER = process.env.ORDERS_CONSUMER_NAME || `engine-${process.pid}`;
const DB_STREAM = process.env.DB_STREAM || "db:stream";

export interface StreamOrderItem {
    streamId: string;
    element: string;
}

// dont accidentally create multiple connections to redis
export class RedisManager {
    private client: RedisClientType;
    private connectPromise: Promise<void>;
    private static instance: RedisManager;

    constructor() {
        const redisUrl =
            process.env.REDIS_URL || "redis://localhost:6379";

        this.client = createClient({
            url: redisUrl
        });

        this.connectPromise = this.client.connect().then(() => this.ensureConsumerGroup());
    }

    private async ensureConsumerGroup(): Promise<void> {
        try {
            await this.client.xGroupCreate(ORDERS_STREAM, ORDERS_GROUP, "0", { MKSTREAM: true });
        } catch (error) {
            if (!(error instanceof Error) || !error.message.includes("BUSYGROUP")) {
                throw error;
            }
        }
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new RedisManager();
        }

        return this.instance;
    }

    public async getPendingOrders(): Promise<StreamOrderItem[]> {
        await this.connectPromise;
        const response = await this.client.xReadGroup(
            ORDERS_GROUP,
            ORDERS_CONSUMER,
            { key: ORDERS_STREAM, id: "0" },
            { COUNT: 100 },
        );
        const messages = (response?.[0]?.messages ?? []) as Array<{ id: string; message: Record<string, string> }>;
        return messages
            .filter((entry) => typeof entry.message.payload === "string")
            .map((entry) => ({
                streamId: entry.id,
                element: entry.message.payload!,
            }));
    }

    public async getNextOrder(): Promise<StreamOrderItem | null> {
        await this.connectPromise;
        const response = await this.client.xReadGroup(
            ORDERS_GROUP,
            ORDERS_CONSUMER,
            { key: ORDERS_STREAM, id: ">" },
            { BLOCK: 0, COUNT: 1 },
        );
        const entry = response?.[0]?.messages?.[0];
        if (!entry || typeof entry.message.payload !== "string") {
            return null;
        }
        return {
            streamId: entry.id,
            element: entry.message.payload,
        };
    }

    public async ackOrder(streamId: string): Promise<void> {
        await this.connectPromise;
        await this.client.xAck(ORDERS_STREAM, ORDERS_GROUP, streamId);
    }

    public async sendResult(clientId: string, payload: any) {
        await this.connectPromise;
        await this.client.publish(
            clientId,
            JSON.stringify(payload)
        );
    }

    public async publishDepth(market: string, payload: unknown): Promise<number> {
        await this.connectPromise;
        return await this.client.publish(
            `market:depth:${market}`,
            JSON.stringify(payload),
        );
    }

    public async publishTrade(market: string, payload: unknown): Promise<number> {
        await this.connectPromise;
        return await this.client.publish(
            `market:trades:${market}`,
            JSON.stringify(payload),
        );
    }

    public async pushMessage(message: any) {
        await this.connectPromise;
        await this.client.xAdd(
            DB_STREAM,
            "*",
            { payload: JSON.stringify(message) },
        );
    }

    public async publishUserEvent(channel: string, payload: unknown): Promise<number> {
        await this.connectPromise;
        return await this.client.publish(channel, JSON.stringify(payload));
    }

    public async close(): Promise<void> {
        await this.connectPromise.catch(() => undefined);
        if (this.client.isOpen) {
            await this.client.quit();
        }
    }
}