import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashIdentifier } from "@/lib/passport";

const WINDOW_MINUTES = 15;
const MAX_FAILS_PER_ACCOUNT = 5;
const MAX_FAILS_PER_IP = 20;

export async function clientIpHash() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return hashIdentifier(`ip:${ip}`);
}

/** True when this account key or IP has too many recent failed logins. */
export async function isRateLimited(keyHash: string, ipHash: string) {
  const db = createAdminClient();
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const [byKey, byIp] = await Promise.all([
    db.from("login_attempts").select("id", { count: "exact", head: true })
      .eq("key_hash", keyHash).eq("success", false).gte("created_at", since),
    db.from("login_attempts").select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash).eq("success", false).gte("created_at", since),
  ]);
  return (byKey.count ?? 0) >= MAX_FAILS_PER_ACCOUNT || (byIp.count ?? 0) >= MAX_FAILS_PER_IP;
}

export async function recordAttempt(keyHash: string, ipHash: string, success: boolean) {
  const db = createAdminClient();
  await db.from("login_attempts").insert({ key_hash: keyHash, ip_hash: ipHash, success });
  if (success) {
    // a successful login clears earlier failures for this account
    await db.from("login_attempts").delete().eq("key_hash", keyHash).eq("success", false);
  }
}
