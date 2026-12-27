import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Counts public form and chat use in the login_attempts table. Rows are saved
 * without an IP hash so they never count toward the login lockout in rate-limit.ts.
 * `keyPattern` may end in % to count a whole group of keys.
 */
export async function usageCount(keyPattern: string, minutes: number): Promise<number> {
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const { count, error } = await createAdminClient()
    .from("login_attempts")
    .select("id", { count: "exact", head: true })
    .like("key_hash", keyPattern)
    .gte("created_at", since);
  if (error || count === null) throw new Error(`Could not read usage: ${error?.message ?? "no count"}`);
  return count;
}

export async function recordUsage(key: string) {
  const { error } = await createAdminClient().from("login_attempts").insert({ key_hash: key, success: false });
  if (error) throw new Error(`Could not record usage: ${error.message}`);
}
