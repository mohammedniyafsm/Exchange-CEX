import "dotenv/config";
import express, { type Request, type Response } from "express";
import AuthRouter from "./router/auth/authRouter.js";
import DepthRouter from "./router/depth/depthRouter.js";
import MarketRouter from "./router/market/marketRouter.js";
import OrderRouter from "./router/order/orderRouter.js";
import WalletRouter from "./router/wallet/wallet.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import { RedisManager } from "./redis/redis.js";

if (!process.env.JWT_SECRET?.trim()) {
  throw new Error("JWT_SECRET is required. Configure it in apps/api/.env before starting the API.");
}

const PORT = process.env.PORT || 3001;
const app = express();

const allowedOrigins = new Set([
  process.env.WEB_ORIGIN || "http://localhost:5173",
  "http://localhost:5174"
]);

/**
 * Applies CORS headers for whitelisted frontend origins and short-circuits
 * preflight OPTIONS requests.
 */
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
});

app.use(express.json());

/**
 * Root sanity-check endpoint to confirm the API HTTP server is reachable.
 */
app.get("/", (_req: Request, res: Response) => {
  res.send("API Working");
});

/**
 * Liveness probe endpoint for container orchestration and uptime checks.
 */
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "api" });
});

/**
 * Readiness probe endpoint that verifies Redis connectivity before accepting traffic.
 */
app.get("/ready", async (_req: Request, res: Response) => {
  const redisReady = await RedisManager.getInstance().isReady();
  if (!redisReady) {
    res.status(503).json({ status: "not_ready", redis: false });
    return;
  }
  res.json({ status: "ready", redis: true });
});

// Route-group rate limiters
const authLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 60 });
const tradeLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 300 });

// API v1 route registrations
app.use("/api/v1/auth", authLimiter, AuthRouter);
app.use("/api/v1/depth", DepthRouter);
app.use("/api/v1/market", MarketRouter);
app.use("/api/v1/orders", tradeLimiter, OrderRouter);
app.use("/api/v1/balance", tradeLimiter, WalletRouter);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
