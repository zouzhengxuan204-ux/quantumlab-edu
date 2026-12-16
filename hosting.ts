import { publicKey } from "./auth-server.js";
import type { WebSite } from "./web-gateway.js";

// Using the configured origin keeps user-controlled Host and Origin out of
// both the Google redirect allowlist and the application's return URL.
export function managedSite(env: NodeJS.ProcessEnv): WebSite | null {
  const site = env.QL_PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL;
  if (!site) {
    if (env.RENDER === "true" || env.QL_HOSTED === "1")
      throw Error("Missing HTTPS origin");
    return null;
  }
  const url = new URL(site);
  if (
    env.QL_SITE ||
    url.protocol !== "https:" ||
    site !== url.origin ||
    !url.hostname.includes(".") ||
    url.hostname.endsWith(".localhost") ||
    /^\d+(\.\d+){3}$/.test(url.hostname)
  )
    throw Error("Expected a single public HTTPS origin");
  const api = env.VITE_SUPABASE_URL || "";
  if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(api) || api === site)
    throw Error("Expected the cloud Supabase project URL");
  const apikey = env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
  if (!publicKey(apikey)) throw Error("A Supabase publishable key is required");
  return {
    site,
    secure: true,
    auth: api + "/auth/v1",
    rest: api + "/rest/v1",
    apikey,
    emailOtp: env.QL_EMAIL_OTP === "1",
  };
}
export function listenPort(env: NodeJS.ProcessEnv, hosted: boolean) {
  const port = Number(hosted ? env.PORT || "10000" : env.QL_PORT || "3101");
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw Error("Invalid port");
  return port;
}
