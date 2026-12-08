"use server";

import { revalidatePath } from "next/cache";
import { ADMINS } from "@/lib/auth";
import { isUuid, staffWithRole } from "@/lib/staff-guard";
import { createClient } from "@/lib/supabase/server";
import { bool, dbError, fail, ok, str, type ActionState } from "@/lib/action-state";

const CATS = ["study", "immigration", "visit"] as const;
const done = () => { revalidatePath("/admin/settings"); return ok("Saved"); };

export async function addCountryAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await staffWithRole(ADMINS))) return fail("Only admins can change settings.");
  const code = (str(fd, "code") ?? "").toUpperCase();
  const name = str(fd, "name");
  if (!/^[A-Z]{2}$/.test(code) || !name) return fail("Enter a 2-letter country code (e.g. RO) and a name.");
  const { error } = await (await createClient()).from("countries").insert({ code, name, sort_order: 500 });
  return error ? fail(dbError(error)) : done();
}

export async function toggleCountryAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await staffWithRole(ADMINS))) return fail("Only admins can change settings.");
  const code = str(fd, "code");
  const { error } = await (await createClient()).from("countries").update({ is_active: bool(fd, "active") }).eq("code", code ?? "");
  return error ? fail(dbError(error)) : done();
}

export async function addSubcategoryAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await staffWithRole(ADMINS))) return fail("Only admins can change settings.");
  const category = CATS.find((c) => c === str(fd, "category"));
  const name = str(fd, "name");
  if (!category || !name) return fail("Choose a category and enter a name.");
  const { error } = await (await createClient()).from("subcategories").insert({ category, name, sort_order: 500 });
  return error ? fail(dbError(error)) : done();
}

export async function toggleSubcategoryAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  if (!(await staffWithRole(ADMINS)) || !isUuid(id)) return fail("Only admins can change settings.");
  const { error } = await (await createClient()).from("subcategories").update({ is_active: bool(fd, "active") }).eq("id", id);
  return error ? fail(dbError(error)) : done();
}

export async function addDocTemplateAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await staffWithRole(ADMINS))) return fail("Only admins can change settings.");
  const category = CATS.find((c) => c === str(fd, "category"));
  const name = str(fd, "name");
  if (!category || !name) return fail("Choose a category and enter a document name.");
  const { error } = await (await createClient()).from("document_templates").insert({ category, name, is_required: bool(fd, "is_required"), position: 900 });
  return error ? fail(dbError(error)) : done();
}

export async function deleteDocTemplateAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  if (!(await staffWithRole(ADMINS)) || !isUuid(id)) return fail("Only admins can change settings.");
  const { error } = await (await createClient()).from("document_templates").delete().eq("id", id);
  return error ? fail(dbError(error)) : done();
}
