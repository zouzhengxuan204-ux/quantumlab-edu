import { createClient } from "@supabase/supabase-js";
import { useState, useEffect } from "react";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// A lazy route may mount after the one-time PASSWORD_RECOVERY event.
const fragment = new URLSearchParams(location.hash.substring(1));
export const recoveryLink = fragment.get("type")==="recovery" && fragment.has("access_token");
export const db = url && key ? createClient(url, key) : null;
export function useOwner() {
  const [id, set] = useState<string | undefined>(db ? undefined : "");
  useEffect(() => {
    const sub = db?.auth.onAuthStateChange((_, s) => set(s?.user.id || ""));
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  return id;
}
export const circuitKey = (id: string) => (id ? "ql1:" + id : "ql1");
