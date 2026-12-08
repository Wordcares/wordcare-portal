import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hashIdentifier, hashPassport, isPlausiblePassport, normalizePassport } from "@/lib/passport";
import { clientIpHash, isRateLimited, recordAttempt } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/env";

// Same answer whether or not the account exists (no account enumeration).
const MESSAGE =
  "If an account with a registered email exists for this passport number, we have sent password reset instructions. If you do not receive an email, please contact your Wordcare counsellor.";

const schema = z.object({ passport: z.string().min(1).max(40) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: MESSAGE });

  const passport = normalizePassport(parsed.data.passport);
  if (!isPlausiblePassport(passport)) return NextResponse.json({ message: MESSAGE });

  const keyHash = hashIdentifier(`forgot:${hashPassport(passport)}`);
  const ipHash = await clientIpHash();
  if (await isRateLimited(keyHash, ipHash)) return NextResponse.json({ message: MESSAGE });
  await recordAttempt(keyHash, ipHash, false); // counts toward the limit (max 5 / 15 min)

  const admin = createAdminClient();
  const { data: client } = await admin
    .from("clients")
    .select("auth_user_id, is_active, email")
    .eq("passport_hash", hashPassport(passport))
    .maybeSingle();

  if (client?.auth_user_id && client.is_active && client.email) {
    const { data } = await admin.auth.admin.getUserById(client.auth_user_id);
    const authEmail = data.user?.email;
    if (authEmail && authEmail.toLowerCase() === client.email.toLowerCase()) {
      const supabase = await createClient();
      await supabase.auth.resetPasswordForEmail(authEmail, { redirectTo: `${SITE_URL}/reset-password` });
    }
  }
  return NextResponse.json({ message: MESSAGE });
}
