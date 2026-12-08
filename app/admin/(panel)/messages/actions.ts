"use server";

import { revalidatePath } from "next/cache";
import { CASE_EDITORS } from "@/lib/auth";
import { isUuid, staffWithRole } from "@/lib/staff-guard";
import { createClient } from "@/lib/supabase/server";
import { dbError, fail, ok, type ActionState } from "@/lib/action-state";

export async function toggleHandledAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = fd.get("id");
  if (!(await staffWithRole(CASE_EDITORS)) || !isUuid(id)) return fail("No permission.");
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").update({ is_handled: fd.get("handled") === "true" }).eq("id", id);
  if (error) return fail(dbError(error));
  revalidatePath("/admin", "layout");
  return ok();
}
