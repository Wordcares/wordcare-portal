"use server";

import { revalidatePath } from "next/cache";
import { CASE_EDITORS } from "@/lib/auth";
import { REQUEST_STATUS } from "@/lib/labels";
import { isUuid, staffWithRole } from "@/lib/staff-guard";
import { createClient } from "@/lib/supabase/server";
import { dbError, fail, ok, str, type ActionState } from "@/lib/action-state";

export async function updateRequestStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = fd.get("id");
  const status = str(fd, "status");
  if (!(await staffWithRole(CASE_EDITORS)) || !isUuid(id)) return fail("No permission.");
  if (!status || !(status in REQUEST_STATUS)) return fail("Choose a status.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("application_requests").update({ status }).eq("id", id).select("id");
  if (error || !data?.length) return fail(dbError(error));
  revalidatePath("/admin", "layout");
  return ok("Saved.");
}
