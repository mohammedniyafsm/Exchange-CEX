import { Router, type Response } from "express";
import type { Router as RouterType } from "express";
import { prisma } from "@repo/db";
import { authMiddleware, type AuthRequest } from "../../middleware/authMiddleware.js";
import { RedisManager } from "../../redis/redis.js";

const OrderRouter: RouterType = Router();

OrderRouter.use(authMiddleware);

/**
 * Lists up to 100 recent orders and their executed trades for the authenticated user.
 */
OrderRouter.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        buyTrades: {
          orderBy: { createdAt: "asc" },
          select: { id: true, tradeId: true, price: true, quantity: true, createdAt: true }
        },
        sellTrades: {
          orderBy: { createdAt: "asc" },
          select: { id: true, tradeId: true, price: true, quantity: true, createdAt: true }
        }
      }
    });

    res.json({
      success: true,
      orders: orders.map((order) => {
        const orderTrades = (order.side === "BUY" ? order.buyTrades : order.sellTrades).map(
          (trade) => ({
            id: trade.id,
            tradeId: trade.tradeId,
            price: Number(trade.price),
            quantity: Number(trade.quantity),
            createdAt: trade.createdAt
          })
        );
        return {
          id: order.id,
          userId: order.userId,
          market: order.market,
          side: order.side,
          price: Number(order.price),
          quantity: Number(order.quantity),
          filled: Number(order.filled),
          status: order.status,
          createdAt: order.createdAt,
          trades: orderTrades
        };
      })
    });
  } catch (error) {
    console.error("Failed to retrieve user orders", error);
    res.status(500).json({ success: false, message: "Unable to retrieve orders" });
  }
});

/**
 * Validates an incoming order payload and dispatches a CREATE_ORDER command to the engine.
 */
OrderRouter.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { market, side, quantity, price, orderType = "LIMIT" } = req.body ?? {};
    const validOrderTypes = ["LIMIT", "MARKET", "IOC", "FOK", "POST_ONLY"];
    const isMarket = orderType === "MARKET";
    if (
      typeof market !== "string" ||
      !/^[A-Z0-9]+_[A-Z0-9]+$/.test(market) ||
      !["BUY", "SELL"].includes(side) ||
      !validOrderTypes.includes(orderType) ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0 ||
      (!isMarket && (!Number.isFinite(Number(price)) || Number(price) <= 0))
    ) {
      res.status(400).json({
        success: false,
        message:
          "A valid market, BUY/SELL side, orderType, positive quantity, and positive price (for non-market orders) are required"
      });
      return;
    }

    const result = (await RedisManager.getInstance().sendAndWait({
      type: "CREATE_ORDER",
      data: {
        userId: req.userId,
        market,
        side,
        orderType,
        quantity: Number(quantity),
        price: isMarket ? Number(price ?? 0) : Number(price)
      }
    })) as {
      type?: string;
      payload?: { orderId?: string; executed?: number; fills?: unknown[]; message?: string };
    };

    if (result.type !== "ORDER_PLACED" || !result.payload?.orderId) {
      res.status(400).json({
        success: false,
        message: result.payload?.message ?? "Order was rejected by the matching engine"
      });
      return;
    }

    res.status(201).json({ success: true, ...result.payload });
  } catch (error) {
    console.error("Failed to place order", error);
    res.status(500).json({
      success: false,
      message: "Unable to place order"
    });
  }
});

/**
 * Resolves the target market for an order and dispatches a CANCEL_ORDER command to the engine.
 */
OrderRouter.delete("/:orderId", async (req: AuthRequest, res: Response) => {
  try {
    const orderId = req.params.orderId;
    if (typeof orderId !== "string") {
      res.status(400).json({ success: false, message: "A valid order ID is required" });
      return;
    }

    const requestedMarket =
      typeof req.query.market === "string"
        ? req.query.market
        : typeof req.body?.market === "string"
          ? req.body.market
          : undefined;

    let targetMarket = requestedMarket;
    if (!targetMarket) {
      const order = await prisma.order.findFirst({
        where: { id: orderId, userId: req.userId! }
      });
      if (!order) {
        res.status(404).json({ success: false, message: "Order not found" });
        return;
      }
      if (!["OPEN", "PARTIALLY_FILLED"].includes(order.status)) {
        res.status(409).json({ success: false, message: "Only open orders can be cancelled" });
        return;
      }
      targetMarket = order.market;
    }

    const result = (await RedisManager.getInstance().sendAndWait({
      type: "CANCEL_ORDER",
      data: { orderId, market: targetMarket, userId: req.userId }
    })) as { type?: string; payload?: { orderId?: string; message?: string } };
    if (result.type !== "ORDER_CANCELLED" || result.payload?.orderId !== orderId) {
      res
        .status(400)
        .json({ success: false, message: result.payload?.message ?? "Unable to cancel order" });
      return;
    }

    res.json({ success: true, orderId });
  } catch (error) {
    console.error("Failed to cancel order", error);
    res.status(500).json({ success: false, message: "Unable to cancel order" });
  }
});

export default OrderRouter;
