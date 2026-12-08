"use server";

import { createClient } from "@/lib/supabase/server";
import { passwordSchema } from "@/lib/password";

export type ChangePasswordState = { ok?: boolean; error?: string };

/** Signed-in user (client or staff) changes their own password; current password is re-checked first. */
export async function changePasswordAction(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const parsed = passwordSchema.safeParse(next);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (next !== confirm) return { error: "The new passwords do not match." };
  if (next === current) return { error: "Please choose a password different from the current one." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return { error: "Please log in again." };

  const check = await supabase.auth.signInWithPassword({ email: data.user.email, password: current });
  if (check.error) return { error: "Your current password is not correct." };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { error: "We could not update your password. Please try again." };
  return { ok: true };
}
