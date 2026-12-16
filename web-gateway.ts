import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
export function siteOptions(port: number) {
  const site = process.env.QL_SITE;
  if (!site) return null;
  const url = new URL(site);
  if (
    url.origin !== site ||
    (url.protocol !== "https:" && site !== "http://127.0.0.1:" + port)
  )
    throw Error("Expected exact HTTPS site or local origin");
  const authPort = Number(process.env.QL_AUTH_PORT),
    restPort = Number(process.env.QL_REST_PORT);
  for (const n of [authPort, restPort])
    if (!Number.isInteger(n) || n < 1024 || n > 65535 || n === port)
      throw Error("Invalid API port");
  return {
    site,
    secure: url.protocol === "https:",
    auth: "http://127.0.0.1:" + authPort,
    rest: "http://127.0.0.1:" + restPort,
  };
}
export type WebSite = NonNullable<ReturnType<typeof siteOptions>> & {
  apikey?: string;
  emailOtp?: boolean;
};
const authPaths = [
  "/auth/v1/authorize",
  "/auth/v1/callback",
  "/auth/v1/token",
  "/auth/v1/logout",
  "/auth/v1/user",
  "/auth/v1/otp",
  "/auth/v1/verify",
];
const restPaths = [
  "/rest/v1/rpc/lab",
  "/rest/v1/rpc/set_lecturer",
  "/rest/v1/foundation_answers",
  "/rest/v1/curriculum_answers",
];
export const isGatewayRoute = (path: string) =>
  authPaths.includes(path) || restPaths.includes(path);
export function googleStart(q: URLSearchParams, site: string) {
  const challenge = q.get("code_challenge") || "";
  if (
    q.get("provider") !== "google" ||
    q.get("redirect_to") !== site + "/" ||
    q.get("code_challenge_method")?.toLowerCase() !== "s256" ||
    !/^[a-zA-Z0-9_-]{43}$/.test(challenge)
  )
    return null;
  return new URLSearchParams({
    provider: "google",
    redirect_to: site + "/",
    code_challenge: challenge,
    code_challenge_method: "s256",
    prompt: "select_account",
  });
}
export function redirectAllowed(
  value: string,
  site: string,
  authorize: boolean,
) {
  try {
    const to = new URL(value);
    return (
      !to.username &&
      !to.password &&
      (authorize
        ? to.origin === "https://accounts.google.com"
        : to.origin === site &&
          to.pathname === "/" &&
          !to.hash.includes("access_token=") &&
          !to.searchParams.has("access_token"))
    );
  } catch {
    return false;
  }
}
const tokenRequest = z.discriminatedUnion("grant", [
  z.object({
    grant: z.literal("pkce"),
    auth_code: z.string().min(1).max(512),
    code_verifier: z.string().min(43).max(128),
  }),
  z.object({
    grant: z.literal("refresh_token"),
    refresh_token: z.string().min(1).max(4096),
  }),
]);
export function installGateway(api: FastifyInstance, web: WebSite) {
  // A proxy can forward a zero-length POST as a chunked request without a
  // media type. Only these handlers ignore the body and rely on the headers.
  const noPayload = new Set([
    "/auth/session",
    "/auth/logout",
    "/auth/v1/logout",
  ]);
  api.addHook("onRequest", async (req) => {
    if (
      req.method === "POST" &&
      noPayload.has(req.url.split("?")[0]) &&
      !req.headers["content-type"] &&
      req.headers["transfer-encoding"] === "chunked"
    )
      req.headers["content-type"] = "text/plain";
  });
  const denial = (r: FastifyReply) =>
    r.code(401).send({ error: "Authentication required" });
  const invalid = (r: FastifyReply) =>
    r.code(400).send({ error: "Invalid request" });
  const limit = (max: number) => ({ rateLimit: { max, timeWindow: 60000 } });
  const exchange = async (req: FastifyRequest, res: FastifyReply) => {
    const u = new URL(req.url, web.site);
    const start = u.pathname === "/auth/v1/authorize";
    const retry = () => res.redirect(web.site + "/?error=redirect");
    const q = start
      ? googleStart(u.searchParams, web.site)
      : new URLSearchParams();
    if (!q) return invalid(res);
    // For a hosted project, Google returns directly to Supabase Auth.
    if (!start && web.apikey) return invalid(res);
    if (!start) {
      for (const k of [
        "code",
        "state",
        "error",
        "error_description",
        "error_code",
      ]) {
        const value = u.searchParams.get(k);
        if (value) q.set(k, value);
      }
      if (!q.has("state")) return retry();
    }
    try {
      const r = await fetch(
        web.auth + (start ? "/authorize?" : "/callback?") + q,
        {
          headers: web.apikey ? { apikey: web.apikey } : {},
          redirect: "manual",
          signal: AbortSignal.timeout(20000),
        },
      );
      const to = r.headers.get("location") || "";
      if (
        r.status < 300 ||
        r.status >= 400 ||
        !redirectAllowed(to, web.site, start) ||
        (start &&
          new URL(to).searchParams.get("redirect_uri") !==
            (web.apikey ? web.auth : web.site + "/auth/v1") + "/callback")
      )
        return retry();
      return res.redirect(to);
    } catch {
      return retry();
    }
  };
  api.get(authPaths[0], { config: limit(35) }, exchange);
  api.get(authPaths[1], { config: limit(35) }, exchange);
  if (web.emailOtp && web.apikey) {
    const email = z
      .string()
      .trim()
      .min(3)
      .max(254)
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    const sendCode = z.object({ email });
    const verifyCode = z.object({
      email,
      token: z.string().regex(/^\d{6,10}$/),
      type: z.literal("email"),
    });
    for (const path of [authPaths[5], authPaths[6]]) {
      const sending = path === authPaths[5];
      api.post(
        path,
        { config: limit(sending ? 6 : 15), bodyLimit: 4096 },
        async (req, res) => {
          if (req.headers.origin !== web.site)
            return res.code(403).send({ message: "Forbidden" });
          const input = (sending ? sendCode : verifyCode).safeParse(req.body);
          if (!input.success) return invalid(res);
          const payload = sending
            ? { email: input.data.email, create_user: true }
            : input.data;
          const response = await fetch(
            web.auth + (sending ? "/otp" : "/verify"),
            {
              method: "POST",
              headers: {
                "content-type": "application/json",
                apikey: web.apikey!,
              },
              body: JSON.stringify(payload),
              redirect: "error",
              signal: AbortSignal.timeout(15000),
            },
          );
          if (!response.ok) {
            await response.body?.cancel();
            return res
              .code(response.status === 429 ? 429 : 400)
              .send({ message: "Email verification unavailable" });
          }
          if (sending) {
            await response.body?.cancel();
            return res.send({});
          }
          const result = await response.json();
          if (!result.access_token || !result.user?.email_confirmed_at)
            return denial(res);
          delete result.provider_token;
          delete result.provider_refresh_token;
          return res.send(result);
        },
      );
    }
  }
  const forward = async (req: FastifyRequest, res: FastifyReply) => {
    const u = new URL(req.url, web.site);
    const token = u.pathname === authPaths[2];
    const rest = restPaths.includes(u.pathname);
    const headers: Record<string, string> = { accept: "application/json" };
    if (web.apikey) headers.apikey = web.apikey;
    const credential = req.headers.authorization || "";
    if (!token) {
      if (!/^Bearer [\w.-]+$/.test(credential)) return denial(res);
      headers.authorization = credential;
    }
    const target = new URL((rest ? web.rest : web.auth) + u.pathname.slice(8));
    const post = req.method === "POST";
    let data = post ? req.body : undefined;
    if (token) {
      const parsed = tokenRequest.safeParse({
        ...(req.body as object),
        grant: u.searchParams.get("grant_type"),
      });
      if (!parsed.success) return invalid(res);
      const { grant, ...payload } = parsed.data;
      target.searchParams.set("grant_type", grant);
      data = payload;
    } else if (!rest && post) {
      target.searchParams.set("scope", "local");
      data = undefined;
    } else if (rest) {
      if (!post) {
        if (!/^eq\.[\da-f-]{36}$/i.test(u.searchParams.get("owner") || ""))
          return invalid(res);
        target.searchParams.set("owner", u.searchParams.get("owner")!);
        target.searchParams.set(
          "select",
          u.pathname === restPaths[2]
            ? "topic,answer"
            : "lesson,answer,version,updated_at",
        );
      } else if (u.pathname === restPaths[3]) {
        headers.prefer = "resolution=merge-duplicates,return=minimal";
        target.searchParams.set("on_conflict", "owner,lesson");
      }
    }
    if (post && data !== undefined)
      headers["content-type"] = "application/json";
    const r = await fetch(target, {
      method: req.method,
      redirect: "error",
      headers,
      body: post ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(14500),
    });
    if (!r.ok) {
      if (rest) return res.code(r.status).send({ message: "Request rejected" });
      return res.code(r.status).send({
        message: "Session not available",
        code: token ? "invalid_grant" : "unauthorized",
      });
    }
    if (r.status === 204 || r.status === 205) return res.code(r.status).send();
    const raw = await r.text();
    if (!raw) return res.code(r.status).send();
    const payload = JSON.parse(raw);
    if (token) {
      delete payload.provider_token;
      delete payload.provider_refresh_token;
    }
    return res.code(r.status).send(payload);
  };
  api.post(authPaths[2], { config: limit(45), bodyLimit: 8192 }, forward);
  api.post(authPaths[3], { config: limit(45) }, forward);
  api.get(authPaths[4], { config: limit(100) }, forward);
  for (const p of [restPaths[0], restPaths[1], restPaths[3]])
    api.post(p, { config: limit(180), bodyLimit: 131072 }, forward);
  for (const p of restPaths.slice(2))
    api.get(p, { config: limit(150) }, forward);
}
