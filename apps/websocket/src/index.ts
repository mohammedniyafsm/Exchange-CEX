import "dotenv/config";
import WebSocket, { WebSocketServer } from "ws";
import { UserManager } from "./userManager.js";


const wss = new WebSocketServer({ port: 8081 });
const aliveSockets = new WeakSet<WebSocket>();

wss.on("connection", (ws: WebSocket) => {
    aliveSockets.add(ws);
    ws.on("pong", () => aliveSockets.add(ws));
    UserManager.getInstance().addUser(ws);
});

const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
        if (!aliveSockets.has(ws)) {
            ws.terminate();
            continue;
        }
        aliveSockets.delete(ws);
        ws.ping();
    }
}, 30_000);

wss.on("close", () => clearInterval(heartbeatInterval));
