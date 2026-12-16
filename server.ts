import { installGateway, siteOptions, isGatewayRoute } from "./web-gateway.js";
import { managedSite, listenPort } from "./hosting.js";
import Fastify from "fastify";
import rate from "@fastify/rate-limit";
import files from "@fastify/static";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { WebSocketServer } from "ws";
import { z } from "zod";
import { available, bench, input } from "./crypto.js";
import { authService } from "./auth-server.js";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const hosted = managedSite(process.env);
const port = listenPort(process.env, !!hosted);
const web = hosted ?? siteOptions(port);
const hosts = web
  ? [new URL(web.site).host]
  : ["127.0.0.1:" + port, "localhost:" + port];
const origin = web?.site ?? process.env.VITE_SUPABASE_URL;
const cloud = origin ? new URL(origin).origin : "";
if (
  cloud &&
  !cloud.startsWith("https://") &&
  !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(cloud)
)
  throw Error("Invalid Supabase URL");
const auth = authService(
  cloud,
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
  web,
);
const api = Fastify({
  bodyLimit: 131072,
  logger: false,
  trustProxy: hosted ? (_address, hop) => hop === 0 : false,
});
// Only static dependencies of the login entry are public. Dynamic route chunks,
// workers, formula fonts and course material require the server session.
const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const open = new Set([
  "/",
  "/index.html",
  "/auth/config",
  "/auth/session",
  "/auth/logout",
]);
function publicEntry(name: string) {
  const chunk = manifest[name];
  if (!chunk || open.has("/" + chunk.file)) return;
  open.add("/" + chunk.file);
  for (const css of chunk.css || []) open.add("/" + css);
  for (const dep of chunk.imports || []) publicEntry(dep);
}
publicEntry("index.html");
await api.register(rate, {
  global: false,
  keyGenerator: (req) =>
    !hosted &&
    web?.secure &&
    typeof req.headers["cf-connecting-ip"] === "string"
      ? req.headers["cf-connecting-ip"]
      : req.ip,
  max: 60,
  timeWindow: 60000,
});
const sameOrigin = (host: string | undefined, value: string | undefined) =>
  hosts.includes(host || "") && value === (web?.site ?? "http://" + host);
api.addHook("onRequest", async (req, res) => {
  res
    .header("Cache-Control", "private, no-store")
    .header("Referrer-Policy", "no-referrer")
    .header("X-Content-Type-Options", "nosniff");
  if (
    hosted &&
    req.url === "/healthz" &&
    (req.method === "GET" || req.method === "HEAD")
  )
    return res.code(200).send({ ok: true });
  if (!hosts.includes(req.headers.host || ""))
    return res.code(403).send({ error: "Forbidden" });
  res.header(
    "Content-Security-Policy",
    "default-src 'self'; base-uri 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; worker-src 'self' blob:; connect-src 'self' " +
      (web
        ? web.site.replace(/^http/, "ws")
        : "ws://localhost:" + port + " ws://127.0.0.1:" + port + " " + cloud),
  );
  const path = req.url.split("?")[0];
  if (
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    !sameOrigin(req.headers.host, req.headers.origin) &&
    !req.headers.authorization
  )
    return res.code(403).send({ error: "Forbidden" });
  if (web?.secure) {
    if (req.headers["x-forwarded-proto"] !== "https")
      return res.code(403).send({ error: "HTTPS required" });
    res.header("Strict-Transport-Security", "max-age=86400");
  }
  if (open.has(path) || (web && isGatewayRoute(path))) return;
  if (!/^\/assets\/[\w.-]+$/.test(path) && !path.startsWith("/api/"))
    return res.code(404).send({ error: "Not found" });
  const ticket = await auth.check(req.raw);
  if (!ticket) return res.code(401).send({ error: "Authentication required" });
  if (
    path.toLowerCase() === ("/" + manifest["admin.tsx"].file).toLowerCase() &&
    ticket.role !== "administrator"
  )
    return res.code(403).send({ error: "Forbidden" });
});
if (web) installGateway(api, web);
const flags =
  "; Path=/; HttpOnly; SameSite=Strict; " +
  (web?.secure ? "Secure; " : "") +
  "Max-Age=";
const limited = { config: { rateLimit: { max: 80, timeWindow: 60000 } } };
api.get("/auth/config", limited, async () => auth.config());
api.post("/auth/session", limited, async (req, res) => {
  if (!sameOrigin(req.headers.host, req.headers.origin))
    return res.code(403).send();
  const config = await auth.config();
  if (config.issue) return res.code(503).send({ issue: config.issue });
  const grant = await auth.exchange(req.raw);
  if (!grant) return res.code(401).send({ issue: "expired" });
  res.header(
    "Set-Cookie",
    "ql_session=" +
      grant.id +
      flags +
      Math.max(1, Math.floor((grant.expires - Date.now()) / 1000)),
  );
  return { id: grant.uid, role: grant.role, expires: grant.expires };
});
const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024 });
const channels = new WeakMap<
  object,
  { id: string; room: string; course: string }
>();
api.post("/auth/logout", async (req, res) => {
  if (!sameOrigin(req.headers.host, req.headers.origin))
    return res.code(403).send();
  const id = auth.cookie(req.raw);
  auth.revoke(req.raw);
  for (const peer of sockets.clients)
    if (channels.get(peer)?.id === id) peer.close(1008);
  return res
    .header("Set-Cookie", "ql_session=" + flags + "0")
    .code(204)
    .send();
});
api.server.on("upgrade", async (req, socket, head) => {
  const reject = () =>
    socket.end("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
  try {
    if (
      (web?.secure && req.headers["x-forwarded-proto"] !== "https") ||
      !sameOrigin(req.headers.host, req.headers.origin) ||
      req.headers.authorization ||
      !auth.cookie(req)
    )
      return reject();
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const parsed = z
      .object({ course: z.uuid(), room: z.uuid() })
      .safeParse(Object.fromEntries(url.searchParams));
    if (url.pathname !== "/live" || !parsed.success) return reject();
    const { room, course } = parsed.data;
    const valid = () => auth.membership(req, room, course);
    if (!(await valid()) || socket.destroyed) return reject();
    sockets.handleUpgrade(req, socket, head, (ws) => {
      channels.set(ws, { room, course, id: auth.cookie(req) });
      ws.on("error", () => ws.terminate());
      const timer = setInterval(async () => {
        if (!(await valid())) ws.close(1008);
      }, 15000);
      ws.once("close", () => clearInterval(timer));
      ws.send("sync");
      let last = 0;
      ws.on("message", async (data) => {
        if (data.toString() !== "sync" || Date.now() - last < 200) return;
        last = Date.now();
        if (!(await valid())) return ws.close(1008);
        for (const peer of sockets.clients) {
          const target = channels.get(peer);
          if (
            target?.room === room &&
            target.course === course &&
            peer.readyState === 1
          )
            peer.send("sync");
        }
      });
    });
  } catch {
    reject();
  }
});
api.get("/api/v1/algorithms", async () => available);
api.post(
  "/api/v1/run",
  { config: { rateLimit: { max: 12, timeWindow: 60000 } } },
  async (req, res) => {
    const x = input.safeParse(req.body);
    if (
      !x.success ||
      !available.includes(x.data.name) ||
      req.headers["x-lab"] !== "1"
    )
      return res.code(400).send({ error: "Invalid or unsupported experiment" });
    return bench(x.data);
  },
);
api.setErrorHandler((err: Error & { statusCode?: number }, _, reply) =>
  reply.code(err.statusCode || 500).send({ error: "Request failed" }),
);
await api.register(files, {
  root: resolve("dist"),
  cacheControl: false,
  etag: false,
  lastModified: false,
});
await api.listen({
  host:
    hosted || (!web && process.env.CONTAINER_LAB === "1")
      ? "0.0.0.0"
      : "127.0.0.1",
  port,
});
console.log(web?.site ?? "http://127.0.0.1:" + port);
