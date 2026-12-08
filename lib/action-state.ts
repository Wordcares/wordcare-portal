export type ActionState = { ok?: boolean; error?: string; message?: string; secret?: string; href?: string };

export const ok = (message?: string, secret?: string): ActionState => ({ ok: true, message, secret });
export const fail = (error: string): ActionState => ({ error });

/** Turn a Postgres / Supabase error into a message staff can act on. */
export function dbError(error: { code?: string; message?: string } | null | undefined, fallback = "Could not save. Please try again.") {
  if (!error) return fallback;
  if (error.code === "23505") return "This value already exists (duplicate). Please check and try again.";
  if (error.code === "42501" || /row-level security|not authorised/i.test(error.message ?? "")) {
    return "You do not have permission to do this.";
  }
  if (error.code === "23503") return "This record is linked to other records and cannot be changed this way.";
  return fallback;
}

/** Empty form values become null so optional columns are cleared properly. */
export function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

export function num(formData: FormData, key: string): number | null {
  const s = str(formData, key);
  if (s === null) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function bool(formData: FormData, key: string): boolean {
  const v = formData.get(key);
  return v === "on" || v === "true" || v === "1";
}
