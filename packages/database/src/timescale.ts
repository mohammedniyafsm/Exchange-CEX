import { Pool } from "pg";

let timescalePool: Pool | null = null;

function getTimescalePool(): Pool | null {
  const connectionString = process.env.TIMESCALE_DATABASE_URL?.trim();
  if (!connectionString) return null;
  if (!timescalePool) {
    timescalePool = new Pool({ connectionString });
  }
  return timescalePool;
}

export type TimescaleCandleRow = {
  time: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export async function queryTimescaleCandles(
  market: string,
  bucket: string,
  limit: number,
): Promise<TimescaleCandleRow[] | null> {
  const pool = getTimescalePool();
  if (!pool) return null;

  const result = await pool.query<TimescaleCandleRow>(
    `
    SELECT
      time_bucket($1::interval, time) AS time,
      first(price, time)                AS open,
      max(price)                        AS high,
      min(price)                        AS low,
      last(price, time)                 AS close,
      sum(quantity)                     AS volume
    FROM trades
    WHERE market = $2
    GROUP BY 1
    ORDER BY 1 DESC
    LIMIT $3
    `,
    [bucket, market, limit],
  );

  return result.rows;
}
