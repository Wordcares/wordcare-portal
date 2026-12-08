import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Client, Staff, StaffRole } from "@/lib/types";

export const getSessionUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

/** The signed-in client record (RLS only returns the caller's own row). */
export const getCurrentClient = cache(async (): Promise<Client | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("*")
    .eq("auth_user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  return (data as Client | null) ?? null;
});

export async function requireClient(): Promise<Client> {
  const client = await getCurrentClient();
  if (!client) redirect("/login");
  return client;
}

export const getCurrentStaff = cache(async (): Promise<Staff | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("staff").select("*").eq("id", user.id).eq("is_active", true).maybeSingle();
  return (data as Staff | null) ?? null;
});

export async function requireStaff(roles?: StaffRole[]): Promise<Staff> {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  if (roles && !roles.includes(staff.role)) redirect("/admin?denied=1");
  return staff;
}

export const CASE_EDITORS: StaffRole[] = ["super_admin", "admin", "application_manager", "counsellor"];
export const FINANCE_EDITORS: StaffRole[] = ["super_admin", "admin", "finance"];
export const ADMINS: StaffRole[] = ["super_admin", "admin"];

export function canEditCases(staff: Staff) {
  return CASE_EDITORS.includes(staff.role);
}
export function canEditFinance(staff: Staff) {
  return FINANCE_EDITORS.includes(staff.role);
}
export function isAdmin(staff: Staff) {
  return ADMINS.includes(staff.role);
}
