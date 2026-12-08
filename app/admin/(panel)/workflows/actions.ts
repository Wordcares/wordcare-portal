"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ADMINS } from "@/lib/auth";
import { isUuid, staffWithRole } from "@/lib/staff-guard";
import { createClient } from "@/lib/supabase/server";
import { bool, dbError, fail, num, ok, str, type ActionState } from "@/lib/action-state";

const CATS = ["study", "immigration", "visit"] as const;

export async function createTemplateAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await staffWithRole(ADMINS))) return fail("Only admins can manage workflows.");
  const name = str(fd, "name");
  const category = CATS.find((c) => c === str(fd, "category"));
  if (!name || !category) return fail("Enter a name and choose a category.");
  const supabase = await createClient();
  const { data: t, error } = await supabase.from("workflow_templates").insert({
    name, category,
    subcategory_id: isUuid(str(fd, "subcategory_id")) ? str(fd, "subcategory_id") : null,
    country_code: str(fd, "country_code"),
  }).select("id").single();
  if (error || !t) return fail(dbError(error));
  const copyFrom = str(fd, "copy_from");
  if (isUuid(copyFrom)) {
    const { data: stages } = await supabase.from("workflow_template_stages").select("position, title, weight, is_optional, description").eq("template_id", copyFrom);
    if (stages?.length) await supabase.from("workflow_template_stages").insert(stages.map((s) => ({ ...s, template_id: t.id })));
  }
  redirect(`/admin/workflows/${t.id}`);
}

export async function updateTemplateAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  if (!(await staffWithRole(ADMINS)) || !isUuid(id)) return fail("Only admins can manage workflows.");
  const supabase = await createClient();
  const { error } = await supabase.from("workflow_templates").update({
    name: str(fd, "name") ?? "Workflow", is_active: bool(fd, "is_active"),
    subcategory_id: isUuid(str(fd, "subcategory_id")) ? str(fd, "subcategory_id") : null,
    country_code: str(fd, "country_code"),
  }).eq("id", id);
  if (error) return fail(dbError(error));
  revalidatePath(`/admin/workflows/${id}`);
  return ok("Workflow saved. New applications will use it; existing applications keep their stages.");
}

export async function saveTemplateStageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const templateId = str(fd, "template_id");
  const id = str(fd, "id");
  if (!(await staffWithRole(ADMINS)) || !isUuid(templateId)) return fail("Only admins can manage workflows.");
  const title = str(fd, "title");
  const weight = num(fd, "weight") ?? 1;
  if (!title || weight <= 0 || weight > 100) return fail("Title and a weight between 0.5 and 100 are required.");
  const supabase = await createClient();
  if (isUuid(id)) {
    const { error } = await supabase.from("workflow_template_stages").update({ title, weight, is_optional: bool(fd, "is_optional") }).eq("id", id).eq("template_id", templateId);
    if (error) return fail(dbError(error));
  } else {
    const { data: last } = await supabase.from("workflow_template_stages").select("position").eq("template_id", templateId).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("workflow_template_stages").insert({ template_id: templateId, title, weight, is_optional: bool(fd, "is_optional"), position: (last?.position ?? 0) + 1 });
    if (error) return fail(dbError(error));
  }
  revalidatePath(`/admin/workflows/${templateId}`);
  return ok("Saved");
}

export async function moveTemplateStageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const templateId = str(fd, "template_id");
  const id = str(fd, "id");
  const dir = str(fd, "dir");
  if (!(await staffWithRole(ADMINS)) || !isUuid(templateId) || !isUuid(id)) return fail("No permission.");
  const supabase = await createClient();
  const { data: stages } = await supabase.from("workflow_template_stages").select("id, position").eq("template_id", templateId).order("position");
  const list = stages ?? [];
  const i = list.findIndex((s) => s.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return ok();
  const a = list[i]!, b = list[j]!;
  // swap via a temporary position to respect the unique constraint
  await supabase.from("workflow_template_stages").update({ position: -1 }).eq("id", a.id);
  await supabase.from("workflow_template_stages").update({ position: a.position }).eq("id", b.id);
  await supabase.from("workflow_template_stages").update({ position: b.position }).eq("id", a.id);
  revalidatePath(`/admin/workflows/${templateId}`);
  return ok();
}

export async function deleteTemplateStageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const templateId = str(fd, "template_id");
  const id = str(fd, "id");
  if (!(await staffWithRole(ADMINS)) || !isUuid(templateId) || !isUuid(id)) return fail("No permission.");
  const supabase = await createClient();
  const { error } = await supabase.from("workflow_template_stages").delete().eq("id", id).eq("template_id", templateId);
  if (error) return fail(dbError(error));
  revalidatePath(`/admin/workflows/${templateId}`);
  return ok("Removed");
}
