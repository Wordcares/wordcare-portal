"use server";

import { createClient } from "@/lib/supabase/server";
import { passwordSchema } from "@/lib/password";

export type ResetState = { error?: string; done?: boolean; redirectTo?: string };

export async function resetPasswordAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (password !== confirm) return { error: "The two passwords do not match." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Your reset link has expired. Please request a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "We could not update your password. Please try again." };

  const { data: staff } = await supabase.from("staff").select("id").eq("id", data.user.id).maybeSingle();
  return { done: true, redirectTo: staff ? "/admin" : "/dashboard" };
}
