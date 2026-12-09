import { createClient, type RedisClientType } from 'redis';
import { DBQuery } from './db.js';
import { startCron } from './TimescaleDB/cron.js';
import { timeScaleClient } from './TimescaleDB/timescaleClient.js';


const DB_STREAM = process.env.DB_STREAM || "db:stream";
const DB_GROUP = process.env.DB_CONSUMER_GROUP || "db-worker-group";
const DB_CONSUMER = process.env.DB_CONSUMER_NAME || `db-worker-${process.pid}`;

async function ensureConsumerGroup(redisClient: RedisClientType<any, any, any, any, any>) {
    try {
        await redisClient.xGroupCreate(DB_STREAM, DB_GROUP, "0", { MKSTREAM: true });
    } catch (error) {
        if (!(error instanceof Error) || !error.message.includes("BUSYGROUP")) {
            throw error;
        }
    }
}

async function processStreamEntries(
    redisClient: RedisClientType<any, any, any, any, any>,
    entries: Array<{ id: string; message: Record<string, string> }>,
) {
    for (const entry of entries) {
        const rawPayload = entry.message.payload;
        if (!rawPayload) {
            await redisClient.xAck(DB_STREAM, DB_GROUP, entry.id);
            continue;
        }
        const data: any = JSON.parse(rawPayload);
        await DBQuery(data);
        await redisClient.xAck(DB_STREAM, DB_GROUP, entry.id);
    }
}

export async function startProcessor() {

    await timeScaleClient.connect();
    console.log("Connected to TimescaleDB");

    const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

    const redisClient = createClient({
        url: redisUrl
    });
    await redisClient.connect();
    console.log("Connected to Redis");

    await ensureConsumerGroup(redisClient);
    startCron();

    let shuttingDown = false;
    const handleShutdown = async (signal: string) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`[DB-WORKER] Received ${signal}, shutting down cleanly...`);
        try {
            if (redisClient.isOpen) {
                await redisClient.quit();
            }
            await timeScaleClient.end().catch(() => undefined);
        } finally {
            process.exit(0);
        }
    };
    process.on("SIGINT", () => void handleShutdown("SIGINT"));
    process.on("SIGTERM", () => void handleShutdown("SIGTERM"));

    // Recover any unacknowledged pending entries from a prior crash before reading new entries.
    while (!shuttingDown) {
        const pending = await redisClient.xReadGroup(
            DB_GROUP,
            DB_CONSUMER,
            { key: DB_STREAM, id: "0" },
            { COUNT: 50 },
        );
        const entries = pending?.[0]?.messages ?? [];
        if (entries.length === 0) break;
        await processStreamEntries(redisClient, entries);
    }

    while (!shuttingDown) {
        const response = await redisClient.xReadGroup(
            DB_GROUP,
            DB_CONSUMER,
            { key: DB_STREAM, id: ">" },
            { BLOCK: 0, COUNT: 10 },
        );
        const entries = response?.[0]?.messages ?? [];
        if (entries.length === 0) continue;
        await processStreamEntries(redisClient, entries);
    }
}

startProcessor();
