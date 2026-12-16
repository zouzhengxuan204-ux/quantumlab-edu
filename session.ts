import {
  createClient,
  type SupabaseClient,
  type Session,
} from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { safePath, isRole, type Role, type LoginIssue } from "./auth-policy";
export type { LoginIssue };
export let db: SupabaseClient | null = null;
let otpEnabled = false;
export const canSignInByEmail = () => otpEnabled;
const targetKey = "ql:destination",
  pendingKey = "ql:oauth-pending";
const locationPath = () => location.hash.slice(1);
const events = new Set<() => void>();
type State = {
  status: "busy" | "denied" | "ready";
  owner?: string;
  role?: Role;
  issue?: LoginIssue;
};
let current: State = { status: "busy" },
  version = 0,
  storageKey = "",
  expires = 0,
  logoutPending = false;
const notify = (s: State) => {
  current = s;
  events.forEach((fn) => fn());
};
function subscribe(fn: () => void) {
  events.add(fn);
  return () => {
    events.delete(fn);
  };
}
export function useAuth() {
  return useSyncExternalStore(subscribe, () => current);
}
export const useOwner = () => useAuth().owner;
export const circuitKey = (id: string) => "ql1:" + id;
export function remember(path: string) {
  sessionStorage.setItem(targetKey, safePath(path));
}
function clear(id?: string) {
  if (id) {
    for (const k of Object.keys(localStorage))
      if (
        k.startsWith("ql:answer:" + id + ":") ||
        k === "ql:resume:" + id ||
        k === "ql:path:" + id
      )
        localStorage.removeItem(k);
    for (const k of ["course", "room"]) sessionStorage.removeItem(k + id);
  }
  sessionStorage.removeItem(pendingKey);
}
const get = (url: string, init?: RequestInit) =>
  fetch(url, {
    cache: "no-store",
    ...init,
    signal: AbortSignal.timeout(12000),
  });
function deny(issue?: LoginIssue) {
  const owner = current.owner;
  if (owner) clear(owner);
  expires = 0;
  if (locationPath() !== "/login") {
    if (!owner && !logoutPending) remember(locationPath());
    history.replaceState(null, "", "/#/login");
  }
  notify({ status: "denied", issue });
}
async function configure() {
  const response = await get("/auth/config");
  if (!response.ok) throw Error();
  const info = await response.json();
  otpEnabled = info.emailOtp === true && !info.issue;
  if (info.issue) return info.issue as LoginIssue;
  if (!db) {
    storageKey = "quantumlab-google-" + new URL(info.url).host;
    db = createClient(info.url, info.key, {
      auth: {
        flowType: "pkce",
        detectSessionInUrl: false,
        persistSession: true,
        autoRefreshToken: true,
        storageKey,
      },
    });
  }
}
function revoke() {
  return get("/auth/logout", { method: "POST" }).catch(() => null);
}
async function verify(session: Session | null) {
  if (logoutPending) return;
  const attempt = ++version;
  if (!session) {
    if (current.owner) {
      sessionStorage.removeItem(targetKey);
      void revoke();
    }
    deny();
    return;
  }
  try {
    const r = await get("/auth/session", {
      method: "POST",
      headers: { Authorization: "Bearer " + session.access_token },
    });
    const result = await r.json();
    if (attempt !== version) return;
    if (
      !r.ok ||
      !result.id ||
      !isRole(result.role) ||
      !(result.expires > Date.now())
    ) {
      if (r.status === 401) {
        localStorage.removeItem(storageKey);
        void revoke();
      }
      deny(result.issue || "expired");
      return;
    }
    if (current.owner && current.owner !== result.id) clear(current.owner);
    if (current.status !== "ready") {
      const dest = safePath(sessionStorage.getItem(targetKey));
      sessionStorage.removeItem(targetKey);
      history.replaceState(null, "", "/#" + dest);
    }
    expires = result.expires;
    notify({ status: "ready", owner: result.id, role: result.role });
  } catch {
    if (attempt === version) deny("unavailable");
  }
}
let subscribed = false;
function subscribeAuth() {
  if (!db || subscribed) return;
  subscribed = true;
  db.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION" || logoutPending) return;
    if (event === "SIGNED_OUT") {
      if (current.owner || current.status === "busy") void verify(null);
      return;
    }
    if (
      event === "TOKEN_REFRESHED" ||
      event === "SIGNED_IN" ||
      event === "USER_UPDATED"
    ) {
      queueMicrotask(() => void verify(session));
    }
  });
}
export async function loginWithGoogle(): Promise<LoginIssue | undefined> {
  try {
    const issue = await configure();
    if (issue || !db) return issue || "missing";
    subscribeAuth();
    const { data, error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + "/",
        skipBrowserRedirect: true,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error || !data.url) return "unavailable";
    sessionStorage.setItem(pendingKey, String(Date.now()));
    location.assign(data.url);
  } catch {
    return "unavailable";
  }
}
export async function emailSignIn(email: string, token?: string) {
  try {
    if (!db || !otpEnabled) return "unavailable";
    subscribeAuth();
    if (!token) {
      const { error } = await db.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true },
      });
      return error
        ? error.status === 429
          ? "limit"
          : "unavailable"
        : undefined;
    }
    const { data, error } = await db.auth.verifyOtp({
      type: "email",
      email,
      token,
    });
    if (error?.status === 429) return "limit";
    if (error || !data.session) return "invalid";
    // The signed-in event goes through the same server verification as OAuth.
    sessionStorage.removeItem(pendingKey);
  } catch {
    return "unavailable";
  }
}
export async function logout() {
  if (logoutPending) return;
  logoutPending = true;
  ++version;
  const id = current.owner;
  notify({ status: "busy" });
  clear(id);
  sessionStorage.removeItem(targetKey);
  history.replaceState(null, "", "/#/login");
  const signOut = db?.auth
    .signOut({ scope: "local" })
    .catch(() => ({ error: true }));
  await Promise.all([
    revoke(),
    Promise.race([
      signOut,
      new Promise((resolve) => setTimeout(resolve, 5500)),
    ]),
  ]);
  if (storageKey) {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(storageKey + "-code-verifier");
  }
  location.reload();
}
async function restore() {
  const query = new URLSearchParams(location.search),
    fragment = new URLSearchParams(locationPath());
  const code = query.get("code"),
    error = query.get("error") || fragment.get("error");
  const callback = !!(code || error || fragment.has("access_token"));
  const stamp = Number(sessionStorage.getItem(pendingKey));
  if (callback) {
    history.replaceState(null, "", "/#/login");
    sessionStorage.removeItem(pendingKey);
  } else if (locationPath() !== "/login") remember(locationPath());
  if (error) {
    deny(
      error === "access_denied"
        ? "cancelled"
        : error.includes("redirect")
          ? "redirect"
          : "expired",
    );
    return;
  }
  if (callback && (!code || !stamp || Date.now() - stamp > 900000)) {
    deny(!stamp ? "redirect" : "expired");
    return;
  }
  const issue = await configure();
  if (issue || !db) {
    deny(issue || "missing");
    return;
  }
  const result = code
    ? await db.auth.exchangeCodeForSession(code)
    : await db.auth.getSession();
  subscribeAuth();
  if (result.error) {
    deny("expired");
    return;
  }
  await verify(result.data.session);
}
export function init() {
  void restore().catch(() => deny("unavailable"));
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey && !event.newValue && current.owner)
      void verify(null);
  });
  setInterval(async () => {
    if (!db || current.status !== "ready") return;
    const before = version;
    try {
      const { data } = await db.auth.getSession();
      if (before === version) await verify(data.session);
    } catch {
      if (before === version) deny("unavailable");
    }
  }, 45000);
  setInterval(() => {
    if (expires && current.status === "ready" && Date.now() >= expires)
      deny("expired");
  }, 1000);
}
