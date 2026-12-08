"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CASE_EDITORS, FINANCE_EDITORS } from "@/lib/auth";
import { isUuid, staffWithRole } from "@/lib/staff-guard";
import { bool, dbError, fail, num, ok, str, type ActionState } from "@/lib/action-state";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const date = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return v && DATE.test(v) ? v : null;
};
const refresh = (appId: string) => {
  revalidatePath(`/admin/applications/${appId}`);
  revalidatePath(`/applications/${appId}`, "layout");
};

const CATEGORIES = ["study", "immigration", "visit"] as const;
const APP_STATUSES = ["active", "on_hold", "approved", "completed", "refused", "withdrawn", "cancelled"] as const;
const STAGE_STATUSES = ["pending", "in_progress", "completed", "action_required", "on_hold", "not_applicable", "rejected"] as const;
const DOC_STATUSES = ["not_submitted", "received", "under_review", "verified", "rejected", "resubmission_required", "not_applicable"] as const;
const ATTEST_TYPES = ["ibcc", "hec", "mofa", "embassy_legalization", "notary", "certified_translation", "other"] as const;
const ATTEST_STATUSES = ["not_required", "pending", "submitted", "under_process", "completed", "rejected"] as const;
const APPT_TYPES = ["embassy", "visa_biometrics", "visa_interview", "university_interview", "medical", "immigration", "other"] as const;
const APPT_STATUSES = ["scheduled", "confirmed", "rescheduled", "completed", "cancelled", "missed"] as const;
const PAY_STATUSES = ["pending", "partially_paid", "paid", "refunded", "cancelled"] as const;

function pick<T extends readonly string[]>(list: T, v: string | null): T[number] | null {
  return v && (list as readonly string[]).includes(v) ? (v as T[number]) : null;
}

async function guard(roles = CASE_EDITORS) {
  return staffWithRole(roles);
}

// ---------------------------------------------------------------- applications
export async function createApplicationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await guard())) return fail("You do not have permission to create applications.");
  const clientId = str(fd, "client_id");
  const category = pick(CATEGORIES, str(fd, "category"));
  if (!isUuid(clientId)) return fail("Please choose a client.");
  if (!category) return fail("Please choose a category.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_application", {
    p_client_id: clientId,
    p_category: category,
    p_subcategory_id: isUuid(str(fd, "subcategory_id")) ? str(fd, "subcategory_id") : null,
    p_country_code: str(fd, "country_code"),
    p_institution: str(fd, "institution"),
    p_program: str(fd, "program"),
    p_intake_date: date(fd, "intake_date"),
    p_manager_id: isUuid(str(fd, "manager_id")) ? str(fd, "manager_id") : null,
    p_counsellor_id: isUuid(str(fd, "counsellor_id")) ? str(fd, "counsellor_id") : null,
    p_template_id: isUuid(str(fd, "template_id")) ? str(fd, "template_id") : null,
  });
  if (error || !data) return fail(dbError(error, "The application could not be created."));
  redirect(`/admin/applications/${data}`);
}

export async function updateApplicationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  if (!(await guard()) || !isUuid(id)) return fail("You do not have permission.");
  const status = pick(APP_STATUSES, str(fd, "status"));
  if (!status) return fail("Please choose a status.");
  const supabase = await createClient();
  const { error } = await supabase.from("applications").update({
    subcategory_id: isUuid(str(fd, "subcategory_id")) ? str(fd, "subcategory_id") : null,
    country_code: str(fd, "country_code"),
    institution: str(fd, "institution"),
    program: str(fd, "program"),
    intake_date: date(fd, "intake_date"),
    manager_id: isUuid(str(fd, "manager_id")) ? str(fd, "manager_id") : null,
    counsellor_id: isUuid(str(fd, "counsellor_id")) ? str(fd, "counsellor_id") : null,
    status,
    status_note: str(fd, "status_note"),
  }).eq("id", id);
  if (error) return fail(dbError(error));
  refresh(id);
  return ok("Application saved. The client has been notified of any status change.");
}

export async function deleteApplicationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const clientId = str(fd, "client_id");
  if (!(await guard(["super_admin", "admin"])) || !isUuid(id)) return fail("Only admins can delete applications.");
  const supabase = await createClient();
  const { error } = await supabase.from("applications").delete().eq("id", id);
  if (error) return fail(dbError(error));
  redirect(isUuid(clientId) ? `/admin/clients/${clientId}` : "/admin/applications");
}

// ---------------------------------------------------------------- stages
export async function updateStageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId)) return fail("No permission.");
  const status = pick(STAGE_STATUSES, str(fd, "status"));
  if (!status) return fail("Choose a status.");
  const supabase = await createClient();
  const { error } = await supabase.from("application_stages")
    .update({ status, client_remarks: str(fd, "client_remarks") })
    .eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Saved");
}

export async function configureStageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId)) return fail("No permission.");
  const title = str(fd, "title");
  const weight = num(fd, "weight");
  if (!title || !weight || weight <= 0 || weight > 100) return fail("Title and a weight between 0.1 and 100 are required.");
  const supabase = await createClient();
  const { error } = await supabase.from("application_stages").update({ title, weight }).eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Stage updated");
}

export async function addStageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(appId)) return fail("No permission.");
  const title = str(fd, "title");
  const weight = num(fd, "weight") ?? 1;
  if (!title) return fail("Enter a stage title.");
  const supabase = await createClient();
  const { data: last } = await supabase.from("application_stages").select("position").eq("application_id", appId)
    .order("position", { ascending: false }).limit(1).maybeSingle();
  const after = num(fd, "after");
  let position = (last?.position ?? 0) + 1;
  if (after !== null && last && after < last.position) {
    // make room: shift later stages down by one (highest first to respect the unique constraint)
    const { data: later } = await supabase.from("application_stages").select("id, position").eq("application_id", appId)
      .gt("position", after).order("position", { ascending: false });
    for (const s of later ?? []) {
      await supabase.from("application_stages").update({ position: s.position + 1 }).eq("id", s.id);
    }
    position = after + 1;
  }
  const { error } = await supabase.from("application_stages").insert({ application_id: appId, title, weight, position });
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Stage added");
}

export async function deleteStageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId)) return fail("No permission.");
  const supabase = await createClient();
  const { error } = await supabase.from("application_stages").delete().eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Stage removed");
}

export async function addNoteAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const staff = await guard();
  const appId = str(fd, "application_id");
  const note = str(fd, "note");
  if (!staff || !isUuid(appId)) return fail("No permission.");
  if (!note) return fail("Write a note first.");
  const supabase = await createClient();
  const { error } = await supabase.from("application_notes").insert({ application_id: appId, note: note.slice(0, 4000), author_id: staff.id });
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Note added (staff only).");
}

// ---------------------------------------------------------------- documents
export async function addDocumentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(appId)) return fail("No permission.");
  const name = str(fd, "name");
  if (!name) return fail("Enter a document name.");
  const supabase = await createClient();
  const { error } = await supabase.from("documents").insert({
    application_id: appId, name, is_required: bool(fd, "is_required"), client_upload_enabled: bool(fd, "client_upload_enabled"), position: 1000,
  });
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Document added to the checklist.");
}

export async function updateDocumentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId)) return fail("No permission.");
  const status = pick(DOC_STATUSES, str(fd, "status"));
  if (!status) return fail("Choose a status.");
  const supabase = await createClient();
  const { error } = await supabase.from("documents").update({
    status,
    staff_remarks: str(fd, "staff_remarks"),
    is_required: bool(fd, "is_required"),
    client_upload_enabled: bool(fd, "client_upload_enabled"),
    received_at: date(fd, "received_at"),
  }).eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Saved");
}

export async function uploadDocumentFileAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  const clientId = str(fd, "client_id");
  const file = fd.get("file");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId) || !isUuid(clientId)) return fail("No permission.");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a file.");
  if (file.size > 10 * 1024 * 1024) return fail("Maximum file size is 10 MB.");
  const supabase = await createClient();
  const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80);
  const path = `${clientId}/${appId}/${crypto.randomUUID()}-${safe}`;
  const up = await supabase.storage.from("documents").upload(path, file, { contentType: file.type || "application/octet-stream" });
  if (up.error) return fail("Upload failed. Allowed: PDF, JPG, PNG, WEBP, Word.");
  const { data: old } = await supabase.from("documents").select("file_path, status").eq("id", id).single();
  const { error } = await supabase.from("documents").update({
    file_path: path, file_name: file.name.slice(0, 120), uploaded_by_client: false,
    status: old?.status === "not_submitted" ? "received" : old?.status,
  }).eq("id", id);
  if (error) return fail(dbError(error));
  if (old?.file_path) await supabase.storage.from("documents").remove([old.file_path]);
  refresh(appId);
  return ok("File uploaded");
}

export async function deleteDocumentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId)) return fail("No permission.");
  const supabase = await createClient();
  const { data: doc } = await supabase.from("documents").select("file_path").eq("id", id).single();
  const { error } = await supabase.from("documents").delete().eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  if (doc?.file_path) await supabase.storage.from("documents").remove([doc.file_path]);
  refresh(appId);
  return ok("Removed");
}

// ---------------------------------------------------------------- attestation
export async function saveAttestationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(appId)) return fail("No permission.");
  const attest_type = pick(ATTEST_TYPES, str(fd, "attest_type"));
  const status = pick(ATTEST_STATUSES, str(fd, "status"));
  const documentId = str(fd, "document_id");
  if (!attest_type || !status) return fail("Choose the attestation type and status.");
  const supabase = await createClient();
  let documentName = str(fd, "document_name");
  if (isUuid(documentId)) {
    const { data: d } = await supabase.from("documents").select("name").eq("id", documentId).single();
    documentName = d?.name ?? documentName;
  }
  if (!documentName) return fail("Choose a document or type its name.");
  const row = {
    application_id: appId, attest_type, status, document_id: isUuid(documentId) ? documentId : null, document_name: documentName,
    submitted_on: date(fd, "submitted_on"), completed_on: date(fd, "completed_on"), remarks: str(fd, "remarks"),
  };
  const { error } = isUuid(id)
    ? await supabase.from("document_attestations").update(row).eq("id", id).eq("application_id", appId)
    : await supabase.from("document_attestations").insert(row);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Attestation saved");
}

export async function deleteAttestationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId)) return fail("No permission.");
  const supabase = await createClient();
  const { error } = await supabase.from("document_attestations").delete().eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Removed");
}

// ---------------------------------------------------------------- appointments
const apptSchema = z.object({
  appt_type: z.enum(APPT_TYPES),
  status: z.enum(APPT_STATUSES),
  appt_date: z.string().regex(DATE, "Choose a date."),
  appt_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
});

export async function saveAppointmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(appId)) return fail("No permission.");
  const parsed = apptSchema.safeParse({
    appt_type: str(fd, "appt_type"), status: str(fd, "status"), appt_date: str(fd, "appt_date") ?? "", appt_time: str(fd, "appt_time"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the appointment details.");
  const row = {
    ...parsed.data, application_id: appId,
    institution: str(fd, "institution"), country_code: str(fd, "country_code"), centre: str(fd, "centre"),
    address: str(fd, "address"), reference_no: str(fd, "reference_no"), instructions: str(fd, "instructions"),
  };
  const supabase = await createClient();
  const { error } = isUuid(id)
    ? await supabase.from("appointments").update(row).eq("id", id).eq("application_id", appId)
    : await supabase.from("appointments").insert(row);
  if (error) return fail(dbError(error));
  refresh(appId);
  revalidatePath("/admin/appointments");
  return ok("Appointment saved. The client has been notified.");
}

export async function deleteAppointmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard()) || !isUuid(id) || !isUuid(appId)) return fail("No permission.");
  const supabase = await createClient();
  const { error } = await supabase.from("appointments").delete().eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Removed");
}

// ---------------------------------------------------------------- payments (finance roles)
export async function savePaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const staff = await guard(FINANCE_EDITORS);
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!staff || !isUuid(appId)) return fail("Only finance staff and admins can edit payments.");
  const status = pick(PAY_STATUSES, str(fd, "status"));
  const invoice = str(fd, "invoice_no");
  const description = str(fd, "description");
  const total = num(fd, "total_fee") ?? 0;
  const paid = num(fd, "amount_paid") ?? 0;
  if (!status || !invoice || !description) return fail("Invoice number, description and status are required.");
  if (total < 0 || paid < 0) return fail("Amounts cannot be negative.");
  const row = {
    application_id: appId, invoice_no: invoice, description, status, total_fee: total, amount_paid: paid,
    currency: (str(fd, "currency") ?? "PKR").toUpperCase().slice(0, 3),
    payment_date: date(fd, "payment_date"), payment_method: str(fd, "payment_method"), receipt_no: str(fd, "receipt_no"),
    receipt_approved: bool(fd, "receipt_approved"),
  };
  const supabase = await createClient();
  const { error } = isUuid(id)
    ? await supabase.from("payments").update(row).eq("id", id).eq("application_id", appId)
    : await supabase.from("payments").insert({ ...row, created_by: staff.id });
  if (error) return fail(dbError(error));
  refresh(appId);
  revalidatePath("/admin/payments");
  return ok("Payment saved");
}

export async function uploadReceiptAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  const clientId = str(fd, "client_id");
  const file = fd.get("file");
  if (!(await guard(FINANCE_EDITORS)) || !isUuid(id) || !isUuid(appId) || !isUuid(clientId)) return fail("No permission.");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a file.");
  if (file.size > 10 * 1024 * 1024) return fail("Maximum file size is 10 MB.");
  const supabase = await createClient();
  const path = `${clientId}/${appId}/receipts/${crypto.randomUUID()}-${file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-60)}`;
  const up = await supabase.storage.from("documents").upload(path, file, { contentType: file.type || "application/pdf" });
  if (up.error) return fail("Upload failed. Use PDF or an image.");
  const { error } = await supabase.from("payments").update({ receipt_path: path }).eq("id", id);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Receipt uploaded");
}

export async function deletePaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const appId = str(fd, "application_id");
  if (!(await guard(["super_admin", "admin"])) || !isUuid(id) || !isUuid(appId)) return fail("Only admins can delete payment records.");
  const supabase = await createClient();
  const { error } = await supabase.from("payments").delete().eq("id", id).eq("application_id", appId);
  if (error) return fail(dbError(error));
  refresh(appId);
  return ok("Removed");
}
