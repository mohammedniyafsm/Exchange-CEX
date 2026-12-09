import { Client } from "pg";

export const timeScaleClient = new Client({
    ...(process.env.TIMESCALE_DATABASE_URL
        ? { connectionString: process.env.TIMESCALE_DATABASE_URL }
        : {
            user: process.env.TIMESCALE_USER,
            host: process.env.TIMESCALE_HOST,
            database: process.env.TIMESCALE_DATABASE,
            password: process.env.TIMESCALE_PASSWORD,
            port: parseInt(process.env.TIMESCALE_PORT ?? "5433"),
        }),
});


export async function saveTradeToTimescale(data: {
    tradeId: number;
    market: string;
    price: number;
    quantity: number;
    quoteQuantity?: number;
    timestamp: number;
}) {
    const tradeTime = new Date(data.timestamp);
    const quoteQty = data.quoteQuantity ?? Number(data.price) * Number(data.quantity);
    await timeScaleClient.query(
        `INSERT INTO trades (time, market, price, quantity, quote_quantity)
         SELECT $1, $2, $3, $4, $5
         WHERE NOT EXISTS (
             SELECT 1 FROM trades
             WHERE time = $1 AND market = $2 AND price = $3 AND quantity = $4
         )`,
        [
            tradeTime,
            data.market,
            data.price,
            data.quantity,
            quoteQty,
        ],
    );
}
