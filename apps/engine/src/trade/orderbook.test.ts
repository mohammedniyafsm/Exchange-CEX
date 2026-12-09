import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { orderBook, Side } from "./orderbook.js";
import { WriteAheadLog } from "../wal/wal.js";

test("orderBook matches BUY against asks in price-time FIFO order", () => {
    const book = new orderBook("SOL", [], [], 0, 0, "USDC");
    book.createOrder({ orderId: "s1", userId: "maker1", side: Side.SELL, price: 100, quantity: 2, filled: 0 });
    book.createOrder({ orderId: "s2", userId: "maker2", side: Side.SELL, price: 100, quantity: 3, filled: 0 });
    book.createOrder({ orderId: "s3", userId: "maker3", side: Side.SELL, price: 101, quantity: 5, filled: 0 });

    const res = book.createOrder({ orderId: "b1", userId: "taker1", side: Side.BUY, price: 100, quantity: 4, filled: 0 });
    assert.equal(res.executed, 4);
    assert.equal(res.fills.length, 2);
    assert.equal(res.fills[0].marketOrderId, "s1");
    assert.equal(res.fills[0].quantity, 2);
    assert.equal(res.fills[1].marketOrderId, "s2");
    assert.equal(res.fills[1].quantity, 2);
    assert.equal(book.asks.length, 2);
    assert.equal(book.asks[0]?.orderId, "s2");
    assert.equal(book.asks[0]?.quantity - book.asks[0]!.filled, 1);
    assert.equal(book.currentPrice, 100);
});

test("orderBook enforces POST_ONLY, IOC, FOK, MARKET, and Self-Trade Prevention", () => {
    const book = new orderBook("SOL", [], [], 0, 0, "USDC");
    book.createOrder({ orderId: "s1", userId: "u1", side: Side.SELL, price: 100, quantity: 2, filled: 0 });

    // POST_ONLY crossing best ask must reject
    const postOnly = book.createOrder({ orderId: "b_po", userId: "u2", side: Side.BUY, price: 100, quantity: 1, filled: 0, orderType: "POST_ONLY" });
    assert.equal(postOnly.rejectedReason, "POST_ONLY_WOULD_TAKE");
    assert.equal(postOnly.executed, 0);

    // Self-Trade Prevention: u1 buying at 100 must NOT match u1's own ask
    const stp = book.createOrder({ orderId: "b_stp", userId: "u1", side: Side.BUY, price: 100, quantity: 1, filled: 0, orderType: "IOC" });
    assert.equal(stp.executed, 0);
    assert.equal(book.asks.length, 1);

    // FOK requiring more than available liquidity must reject without mutating book
    const fokFail = book.createOrder({ orderId: "b_fok", userId: "u2", side: Side.BUY, price: 100, quantity: 5, filled: 0, orderType: "FOK" });
    assert.equal(fokFail.rejectedReason, "FOK_INSUFFICIENT_LIQUIDITY");
    assert.equal(book.asks.length, 1);

    // IOC partial fill executes available 2 and does not rest remainder
    const ioc = book.createOrder({ orderId: "b_ioc", userId: "u2", side: Side.BUY, price: 100, quantity: 5, filled: 0, orderType: "IOC" });
    assert.equal(ioc.executed, 2);
    assert.equal(book.bids.length, 0);
    assert.equal(book.asks.length, 0);

    // MARKET order sweeps across price levels
    book.createOrder({ orderId: "s2", userId: "u1", side: Side.SELL, price: 105, quantity: 1, filled: 0 });
    book.createOrder({ orderId: "s3", userId: "u1", side: Side.SELL, price: 110, quantity: 2, filled: 0 });
    const mkt = book.createOrder({ orderId: "b_mkt", userId: "u2", side: Side.BUY, price: 0, quantity: 2, filled: 0, orderType: "MARKET" });
    assert.equal(mkt.executed, 2);
    assert.equal(book.asks.length, 1);
    assert.equal(book.asks[0]?.orderId, "s3");
    assert.equal(book.currentPrice, 110);
});

test("WriteAheadLog appends, reads after checkpoint, and compacts cleanly", () => {
    const dir = mkdtempSync(join(tmpdir(), "cryptolattice-wal-"));
    try {
        const walPath = join(dir, "wal.jsonl");
        const wal = new WriteAheadLog(walPath, 0);
        const e1 = wal.append({ streamId: "1-0", timestamp: 1, clientId: "c1", message: { type: "DEPOSIT", data: {} } });
        const e2 = wal.append({ streamId: "2-0", timestamp: 2, clientId: "c2", message: { type: "CREATE_ORDER", data: {} } });
        const e3 = wal.append({ streamId: "3-0", timestamp: 3, clientId: "c3", message: { type: "CANCEL_ORDER", data: {} } });

        assert.equal(e1.seq, 1);
        assert.equal(e2.seq, 2);
        assert.equal(e3.seq, 3);
        assert.deepEqual(wal.readAfter(1).map((e) => e.seq), [2, 3]);
        assert.equal(wal.getAllStreamIds().size, 3);

        wal.compact(2);
        assert.deepEqual(wal.readAfter(0).map((e) => e.seq), [3]);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
