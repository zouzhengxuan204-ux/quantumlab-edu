import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { isRole, providerIssue, type Role } from "./auth-policy.js";
import type { IncomingMessage } from "node:http";
export function publicKey(key: string) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true;
  try {
    return (
      JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString())
        .role === "anon" && key.split(".").length === 3
    );
  } catch {
    return false;
  }
}
export function authService(
  url: string,
  key: string,
  web?: import("./web-gateway").WebSite | null,
) {
  const configured = !!url && publicKey(key);
  const timed: typeof fetch = (input, init) =>
    fetch(
      web && String(input).startsWith(url + "/auth/v1/")
        ? web.auth + String(input).slice(url.length + 8)
        : input,
      {
        ...init,
        redirect: "error",
        signal: AbortSignal.timeout(6500),
      },
    );
  const auth = configured
    ? createClient(url, key, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
        global: { fetch: timed },
      }).auth
    : null;
  type Ticket = { token: string; uid: string; role: Role; expires: number };
  const tickets = new Map<string, Ticket>();
  const cookie = (req: IncomingMessage) =>
    req.headers.cookie?.match(
      /(?:^|;\s*)ql_session=([a-f0-9]{64})(?:;|$)/,
    )?.[1] || "";
  const revoke = (req: IncomingMessage) => tickets.delete(cookie(req));
  setInterval(() => {
    for (const [k, t] of tickets)
      if (t.expires <= Date.now()) tickets.delete(k);
  }, 30000).unref();
  async function config() {
    if (!auth) return { issue: "missing" };
    try {
      const r = await timed(url + "/auth/v1/settings", {
        headers: { apikey: key },
      });
      if (!r.ok) return { issue: r.status === 401 ? "invalid" : "unavailable" };
      const settings = await r.json();
      const issue = providerIssue(settings, web?.emailOtp);
      const emailOtp =
        !!web?.emailOtp &&
        settings.external?.email === true &&
        settings.mailer_autoconfirm === false;
      return issue ? { issue } : { url, key, emailOtp };
    } catch {
      return { issue: "unavailable" };
    }
  }
  async function rpc(token: string, method: string, params: unknown) {
    const r = await timed((web?.rest ?? url + "/rest/v1") + "/rpc/" + method, {
      method: "POST",
      headers: {
        apikey: key,
        authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });
    if (!r.ok) return null;
    return await r.json();
  }
  async function verify(token: string): Promise<Ticket | null> {
    if (!auth || !token || token.length > 12288) return null;
    try {
      const { data, error } = await auth.getUser(token);
      if (error || !data.user || data.user.is_anonymous) return null;
      const row = await rpc(token, "quantumlab_session", {});
      if (row?.id !== data.user.id || !isRole(row?.role)) return null;
      const expires = Number(row.expires) * 1000;
      if (!Number.isFinite(expires) || expires <= Date.now()) return null;
      return { token, uid: data.user.id, role: row.role, expires };
    } catch {
      return null;
    }
  }
  const inflight = new Map<Ticket, Promise<Ticket | null>>();
  async function check(req: IncomingMessage) {
    const header = req.headers.authorization;
    if (header !== undefined) {
      const token = /^Bearer ([^\s]+)$/i.exec(header)?.[1];
      if (!token || (await config()).issue) return null;
      return verify(token);
    }
    const id = cookie(req),
      ticket = tickets.get(id);
    if (!ticket || ticket.expires <= Date.now()) return null;
    let check = inflight.get(ticket);
    if (!check) {
      check = verify(ticket.token).finally(() => inflight.delete(ticket));
      inflight.set(ticket, check);
    }
    const valid = await check;
    return tickets.get(id) === ticket && valid?.uid === ticket.uid
      ? valid
      : null;
  }
  async function exchange(req: IncomingMessage) {
    const ticket = await verify(
      /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || "")?.[1] || "",
    );
    if (!ticket) return null;
    const prior = cookie(req),
      old = tickets.get(prior);
    const id =
      old?.uid === ticket.uid && old.token === ticket.token
        ? prior
        : randomBytes(32).toString("hex");
    if (old) tickets.delete(prior);
    tickets.set(id, ticket);
    return { id, uid: ticket.uid, role: ticket.role, expires: ticket.expires };
  }
  async function membership(
    req: IncomingMessage,
    room: string,
    course: string,
  ) {
    try {
      const ticket = await check(req);
      if (!ticket) return false;
      const result = await rpc(ticket.token, "lab", {
        action: "sync",
        p: { course, room },
      });
      return !!result?.state && result.state.status !== "ended";
    } catch {
      return false;
    }
  }
  return { check, exchange, revoke, cookie, membership, config };
}
