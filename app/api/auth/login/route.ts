import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hashPassport, isPlausiblePassport, normalizePassport } from "@/lib/passport";
import { clientIpHash, isRateLimited, recordAttempt } from "@/lib/rate-limit";
import { REMEMBER_COOKIE } from "@/lib/env";

const GENERIC_ERROR =
  "The passport number or password is incorrect, or the account is not active. Please try again or contact Wordcare.";
const LOCKED_ERROR = "Too many unsuccessful attempts. Please wait 15 minutes and try again.";
// Used so that unknown passports take as long as real ones (no account enumeration by timing)
const DECOY_EMAIL = "no-account@invalid.wordcares.com";

const schema = z.object({
  passport: z.string().min(1).max(40),
  password: z.string().min(1).max(200),
  remember: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });

  const { password, remember } = parsed.data;
  const passport = normalizePassport(parsed.data.passport);
  const keyHash = isPlausiblePassport(passport) ? hashPassport(passport) : hashPassport("INVALID");
  const ipHash = await clientIpHash();

  if (await isRateLimited(keyHash, ipHash)) {
    return NextResponse.json({ error: LOCKED_ERROR }, { status: 429 });
  }

  const admin = createAdminClient();
  let email = DECOY_EMAIL;
  let allowed = false;

  if (isPlausiblePassport(passport)) {
    const { data: client } = await admin
      .from("clients")
      .select("auth_user_id, is_active")
      .eq("passport_hash", keyHash)
      .maybeSingle();
    if (client?.auth_user_id && client.is_active) {
      const { data } = await admin.auth.admin.getUserById(client.auth_user_id);
      if (data.user?.email) {
        email = data.user.email;
        allowed = true;
      }
    }
  }

  const cookieStore = await cookies();
  cookieStore.set(REMEMBER_COOKIE, remember ? "1" : "0", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });

  const supabase = await createClient(remember);
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !allowed) {
    if (!error) await supabase.auth.signOut();
    await recordAttempt(keyHash, ipHash, false);
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  await recordAttempt(keyHash, ipHash, true);
  return NextResponse.json({ ok: true, redirect: "/dashboard" });
}
