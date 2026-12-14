import Fastify from "fastify";
import { WebSocketServer } from "ws";
import rate from "@fastify/rate-limit";
import files from "@fastify/static";
import { resolve } from "node:path";
import { available, bench, input } from "./crypto.js";
const api = Fastify({ bodyLimit: 4096, logger: false });
const sockets = new WebSocketServer({
  server: api.server,
  path: "/live",
  maxPayload: 8192,
  verifyClient: ({ origin }: { origin: string }) =>
    origin === "http://127.0.0.1:3100" || origin === "http://localhost:3100",
});
const channels = new WeakMap<object, string>();
sockets.on("connection", (socket) => {
  const timer = setTimeout(() => socket.close(), 60000);
  socket.once("close", () => clearTimeout(timer));
  socket.once("message", async (raw) => {
    try {
      const { token, course, room } = JSON.parse(raw.toString());
      const check = await fetch(cloud + "/rest/v1/rpc/lab", {
        method: "POST",
        headers: {
          apikey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "sync", p: { course, room } }),
      });
      if (!check.ok) return socket.close();
      channels.set(socket, room);
      socket.send("sync");
      let last = 0;
      socket.on("message", () => {
        if (Date.now() - last < 100) return;
        last = Date.now();
        for (const peer of sockets.clients)
          if (channels.get(peer) === room) peer.send("sync");
      });
    } catch {
      socket.close();
    }
  });
});
const cloud = process.env.VITE_SUPABASE_URL
  ? new URL(process.env.VITE_SUPABASE_URL).origin
  : "";
await api.register(rate, { global: false, max: 60, timeWindow: 60000 });
api.addHook("onRequest", async (req, res) => {
  if (!["127.0.0.1:3100", "localhost:3100"].includes(req.headers.host || ""))
    return res.code(403).send({ error: "Invalid host" });
  res.header(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; worker-src 'self' blob:; connect-src 'self' ws://localhost:3100 ws://127.0.0.1:3100 " +
      cloud,
  );
});
api.get("/api/v1/algorithms", async () => available);
api.post(
  "/api/v1/run",
  { config: { rateLimit: { max: 12, timeWindow: 60000 } } },
  async (req, res) => {
    let x = input.safeParse(req.body);
    if (
      !x.success ||
      !available.includes(x.data.name) ||
      req.headers["x-lab"] !== "1"
    )
      return res.code(400).send({ error: "Invalid or unsupported experiment" });
    return bench(x.data);
  },
);
api.setErrorHandler((e: Error & { statusCode?: number }, _, reply) =>
  reply
    .code(e.statusCode || 500)
    .send({ error: "Experiment unavailable or rate limited" }),
);
await api.register(files, { root: resolve("dist") });
await api.listen({
  host: process.env.CONTAINER_LAB === "1" ? "0.0.0.0" : "127.0.0.1",
  port: 3100,
});
console.log("http://127.0.0.1:3100");
