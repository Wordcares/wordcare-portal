"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ADMINS } from "@/lib/auth";
import { isUuid, staffWithRole } from "@/lib/staff-guard";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateTempPassword } from "@/lib/password";
import { dbError, fail, ok, str, type ActionState } from "@/lib/action-state";

const ROLES = ["super_admin", "admin", "application_manager", "counsellor", "finance", "viewer"] as const;

export async function createStaffAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await staffWithRole(ADMINS);
  if (!me) return fail("Only admins can add employees.");
  const parsed = z.object({
    full_name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email(),
    phone: z.string().trim().max(40).nullable(),
    role: z.enum(ROLES),
  }).safeParse({ full_name: str(fd, "full_name"), email: str(fd, "email"), phone: str(fd, "phone"), role: str(fd, "role") });
  if (!parsed.success) return fail("Please enter a name, a valid email and a role.");
  if (parsed.data.role === "super_admin" && me.role !== "super_admin") return fail("Only a super admin can create another super admin.");

  const password = generateTempPassword();
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email, password, email_confirm: true, app_metadata: { kind: "staff" },
  });
  if (error || !data.user) return fail("Could not create the login. The email may already be in use.");
  const supabase = await createClient();
  const { error: e2 } = await supabase.from("staff").insert({ id: data.user.id, ...parsed.data });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    return fail(dbError(e2));
  }
  revalidatePath("/admin/staff");
  return ok(`${parsed.data.full_name} can now log in at /admin/login with ${parsed.data.email}. Temporary password:`, password);
}

export async function updateStaffAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await staffWithRole(ADMINS);
  const id = str(fd, "id");
  if (!me || !isUuid(id)) return fail("Only admins can edit employees.");
  const role = ROLES.find((r) => r === str(fd, "role"));
  const active = fd.get("is_active") === "on";
  if (!role) return fail("Choose a role.");
  if (id === me.id && (role !== me.role || !active)) return fail("You cannot change your own role or deactivate yourself.");
  const supabase = await createClient();
  const { data: target } = await supabase.from("staff").select("role").eq("id", id).single();
  if ((target?.role === "super_admin" || role === "super_admin") && me.role !== "super_admin") {
    return fail("Only a super admin can change super admin accounts.");
  }
  const { error } = await supabase.from("staff").update({ role, is_active: active, full_name: str(fd, "full_name") ?? undefined, phone: str(fd, "phone") }).eq("id", id);
  if (error) return fail(dbError(error));
  await createAdminClient().auth.admin.updateUserById(id, { ban_duration: active ? "none" : "876000h" });
  revalidatePath("/admin/staff");
  return ok("Saved");
}

export async function resetStaffPasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await staffWithRole(ADMINS);
  const id = str(fd, "id");
  if (!me || !isUuid(id)) return fail("Only admins can reset passwords.");
  const supabase = await createClient();
  const { data: target } = await supabase.from("staff").select("role").eq("id", id).single();
  if (target?.role === "super_admin" && me.role !== "super_admin") return fail("Only a super admin can reset a super admin's password.");
  const password = generateTempPassword();
  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
  if (error) return fail("Could not reset the password.");
  return ok("New temporary password:", password);
}
