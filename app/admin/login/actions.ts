"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { hashIdentifier } from "@/lib/passport";
import { clientIpHash, isRateLimited, recordAttempt } from "@/lib/rate-limit";
import { REMEMBER_COOKIE } from "@/lib/env";
import type { ActionState } from "@/lib/action-state";

const GENERIC = "Incorrect email or password, or your account is not active.";

export async function adminLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z
    .object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: GENERIC };

  const keyHash = hashIdentifier(`staff:${parsed.data.email}`);
  const ipHash = await clientIpHash();
  if (await isRateLimited(keyHash, ipHash)) {
    return { error: "Too many unsuccessful attempts. Please wait 15 minutes and try again." };
  }

  // Staff sessions are never "remembered": they end when the browser closes.
  (await cookies()).set(REMEMBER_COOKIE, "0", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  const supabase = await createClient(false);
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    await recordAttempt(keyHash, ipHash, false);
    return { error: GENERIC };
  }

  const { data: staff } = await supabase.from("staff").select("id, is_active").eq("id", data.user.id).maybeSingle();
  if (!staff?.is_active) {
    await supabase.auth.signOut();
    await recordAttempt(keyHash, ipHash, false);
    return { error: GENERIC };
  }

  await recordAttempt(keyHash, ipHash, true);
  return { ok: true };
}
