import "server-only";
import { getCurrentStaff } from "@/lib/auth";
import type { Staff, StaffRole } from "@/lib/types";

/** For server actions: returns the staff member if they hold one of the roles, else null. */
export async function staffWithRole(roles: StaffRole[]): Promise<Staff | null> {
  const staff = await getCurrentStaff();
  if (!staff || !roles.includes(staff.role)) return null;
  return staff;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}
