"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CASE_EDITORS } from "@/lib/auth";
import { staffWithRole, isUuid } from "@/lib/staff-guard";
import { hashPassport, isPlausiblePassport, last4, normalizePassport } from "@/lib/passport";
import { generateTempPassword, passwordSchema } from "@/lib/password";
import { bool, dbError, fail, ok, str, type ActionState } from "@/lib/action-state";

const clientSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required.").max(160),
  email: z.string().trim().toLowerCase().email("Email is not valid.").max(200).nullable(),
  phone: z.string().trim().max(40).nullable(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  nationality: z.string().trim().max(80).nullable(),
  city: z.string().trim().max(80).nullable(),
  address: z.string().trim().max(400).nullable(),
  passport_expiry: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  counsellor_id: z.string().uuid().nullable(),
});

function readClient(formData: FormData) {
  return clientSchema.safeParse({
    full_name: str(formData, "full_name") ?? "",
    email: str(formData, "email"),
    phone: str(formData, "phone"),
    date_of_birth: str(formData, "date_of_birth"),
    nationality: str(formData, "nationality"),
    city: str(formData, "city"),
    address: str(formData, "address"),
    passport_expiry: str(formData, "passport_expiry"),
    counsellor_id: str(formData, "counsellor_id"),
  });
}

/** Email used for the Supabase login account. Real email when possible (enables password reset). */
function loginEmail(clientCode: string, email: string | null) {
  return email ?? `${clientCode.toLowerCase()}@clients.wordcares.com`;
}

async function createLogin(clientId: string, clientCode: string, email: string | null, password: string) {
  const admin = createAdminClient();
  const metadata = { kind: "client", client_id: clientId };
  const primaryEmail = loginEmail(clientCode, email);
  const internalEmail = loginEmail(clientCode, null);

  // A real email may already belong to a staff member or a family member.
  // In that case use the unique client-code address for this portal identity.
  let res = await admin.auth.admin.createUser({
    email: primaryEmail,
    password,
    email_confirm: true,
    app_metadata: metadata,
  });
  if (res.error && email && primaryEmail.toLowerCase() !== internalEmail.toLowerCase()) {
    const primaryError = res.error;
    res = await admin.auth.admin.createUser({
      email: internalEmail,
      password,
      email_confirm: true,
      app_metadata: metadata,
    });
    if (res.error) {
      console.error("[client-login] Could not create either client auth identity", {
        clientId,
        primaryEmailError: primaryError.message,
        internalEmailError: res.error.message,
      });
      return { error: `Portal login could not be created. Supabase reported: ${res.error.message}` };
    }
  }
  if (res.error || !res.data.user) {
    const reason = res.error?.message ?? "Supabase did not return a user record.";
    console.error("[client-login] Auth user creation failed", { clientId, reason });
    return { error: `Portal login could not be created. Supabase reported: ${reason}` };
  }

  const { data: linkedClient, error: linkError } = await admin
    .from("clients")
    .update({ auth_user_id: res.data.user.id })
    .eq("id", clientId)
    .select("id")
    .maybeSingle();
  if (linkError || !linkedClient) {
    // Keep the auth identity for diagnosis/retry; deleting it here can make a
    // subsequent retry fail if the provider has not fully released the email.
    console.error("[client-login] Auth user created but client link failed", {
      clientId,
      authUserId: res.data.user.id,
      reason: linkError?.message ?? "No matching client row was updated.",
    });
    return { error: `The login account was created but could not be linked. Database reported: ${linkError?.message ?? "No matching client record was found in the configured Supabase project."}` };
  }
  return { ok: true };
}

export async function createClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await staffWithRole(CASE_EDITORS);
  if (!staff) return fail("You do not have permission to register clients.");
  const parsed = readClient(formData);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");

  const passport = normalizePassport(str(formData, "passport_number") ?? "");
  if (!isPlausiblePassport(passport)) return fail("Please enter a valid passport number (5–20 letters/numbers).");
  const wantLogin = bool(formData, "create_login");
  const chosen = str(formData, "password");
  if (wantLogin && chosen) {
    const p = passwordSchema.safeParse(chosen);
    if (!p.success) return fail(p.error.issues[0]?.message ?? "Password too weak.");
  }

  const supabase = await createClient();
  const { data: client, error } = await supabase
    .from("clients")
    .insert({ ...parsed.data, passport_hash: hashPassport(passport), passport_last4: last4(passport), created_by: staff.id, client_code: "" })
    .select("id, client_code")
    .single();
  if (error || !client) {
    return fail(error?.code === "23505" ? "A client with this passport number is already registered." : dbError(error));
  }
  await supabase.from("client_identity").insert({ client_id: client.id, passport_number: passport, cnic: str(formData, "cnic") });

  let secret: string | undefined;
  let note = "";
  if (wantLogin) {
    const password = chosen ?? generateTempPassword();
    const res = await createLogin(client.id, client.client_code, parsed.data.email, password);
    if (res.ok) secret = chosen ? undefined : password;
    else note = ` The client profile was saved, but portal login creation failed: ${res.error} Open this client's record and use “Create portal login” to retry after correcting the reported issue.`;
  }
  revalidatePath("/admin/clients");
  return {
    ok: true,
    message: `Client ${client.client_code} registered.${note}${secret ? " Temporary password:" : ""}`,
    secret,
    href: `/admin/clients/${client.id}`,
  };
}

export async function updateClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await staffWithRole(CASE_EDITORS);
  const id = formData.get("id");
  if (!staff || !isUuid(id)) return fail("You do not have permission to edit clients.");
  const parsed = readClient(formData);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");

  const supabase = await createClient();
  const { data: before } = await supabase.from("clients").select("email, auth_user_id, client_code").eq("id", id).single();
  const { error } = await supabase.from("clients").update(parsed.data).eq("id", id);
  if (error) return fail(dbError(error));
  await supabase.from("client_identity").upsert({ client_id: id, cnic: str(formData, "cnic") }, { onConflict: "client_id" });

  // keep the login email in step with the client's email so password reset emails reach them
  if (before?.auth_user_id && before.email !== parsed.data.email) {
    const admin = createAdminClient();
    await admin.auth.admin.updateUserById(before.auth_user_id, {
      email: loginEmail(before.client_code, parsed.data.email), email_confirm: true,
    });
  }
  revalidatePath(`/admin/clients/${id}`);
  return ok("Client details saved.");
}

export async function updatePassportAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await staffWithRole(CASE_EDITORS);
  const id = formData.get("id");
  if (!staff || !isUuid(id)) return fail("You do not have permission.");
  const passport = normalizePassport(str(formData, "passport_number") ?? "");
  if (!isPlausiblePassport(passport)) return fail("Please enter a valid passport number.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("clients")
    .update({ passport_hash: hashPassport(passport), passport_last4: last4(passport), passport_expiry: str(formData, "passport_expiry") })
    .eq("id", id);
  if (error) return fail(error.code === "23505" ? "Another client already uses this passport number." : dbError(error));
  await supabase.from("client_identity").upsert({ client_id: id, passport_number: passport }, { onConflict: "client_id" });
  revalidatePath(`/admin/clients/${id}`);
  return ok("Passport updated. The client now logs in with the new passport number.");
}

export async function createOrResetLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await staffWithRole(CASE_EDITORS);
  const id = formData.get("id");
  if (!staff || !isUuid(id)) return fail("You do not have permission.");
  const chosen = str(formData, "password");
  if (chosen) {
    const p = passwordSchema.safeParse(chosen);
    if (!p.success) return fail(p.error.issues[0]?.message ?? "Password too weak.");
  }
  const password = chosen ?? generateTempPassword();

  const supabase = await createClient();
  const { data: client } = await supabase.from("clients").select("id, client_code, email, auth_user_id, passport_hash").eq("id", id).single();
  if (!client) return fail("Client not found.");
  if (!client.passport_hash) return fail("Add the client's passport number first; it is their login ID.");

  if (client.auth_user_id) {
    const { error } = await createAdminClient().auth.admin.updateUserById(client.auth_user_id, { password });
    if (error) return fail("The password could not be reset.");
  } else {
    const res = await createLogin(client.id, client.client_code, client.email, password);
    if (res.error) return fail(res.error);
  }
  revalidatePath(`/admin/clients/${id}`);
  return ok(
    client.auth_user_id ? "Password reset." : "Portal login created. The client logs in with their passport number.",
    chosen ? undefined : password,
  );
}

export async function setClientActiveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await staffWithRole(CASE_EDITORS);
  const id = formData.get("id");
  if (!staff || !isUuid(id)) return fail("You do not have permission.");
  const active = formData.get("active") === "true";
  const supabase = await createClient();
  const { data: client, error } = await supabase.from("clients").update({ is_active: active }).eq("id", id).select("auth_user_id").single();
  if (error) return fail(dbError(error));
  if (client?.auth_user_id) {
    // a ban also ends existing sessions at their next refresh
    await createAdminClient().auth.admin.updateUserById(client.auth_user_id, { ban_duration: active ? "none" : "876000h" });
  }
  revalidatePath(`/admin/clients/${id}`);
  return ok(active ? "Account activated." : "Account deactivated. The client can no longer log in.");
}

export async function uploadAvatarAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const staff = await staffWithRole(CASE_EDITORS);
  const id = formData.get("id");
  const file = formData.get("photo");
  if (!staff || !isUuid(id)) return fail("You do not have permission.");
  if (!(file instanceof File) || file.size === 0) return fail("Please choose a photo.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return fail("Use a JPG, PNG or WEBP image.");
  if (file.size > 2 * 1024 * 1024) return fail("The photo must be smaller than 2 MB.");

  const supabase = await createClient();
  const ext = file.type.split("/")[1];
  const path = `${id}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
  if (up.error) return fail("Upload failed.");
  const { data: old } = await supabase.from("clients").select("profile_photo_path").eq("id", id).single();
  await supabase.from("clients").update({ profile_photo_path: path }).eq("id", id);
  if (old?.profile_photo_path) await supabase.storage.from("avatars").remove([old.profile_photo_path]);
  revalidatePath(`/admin/clients/${id}`);
  return ok("Profile picture updated.");
}
