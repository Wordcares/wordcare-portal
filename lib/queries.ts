import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { AppCategory, Application, Country, Stage, Subcategory } from "@/lib/types";

export type AppSummary = Application & {
  subcategory_name: string | null;
  country_name: string | null;
  percent: number;
  action_required: number;
};

/** Applications visible to the caller (RLS decides which), enriched for display. */
export async function listApplications(filter?: { clientId?: string }) {
  const supabase = await createClient();
  let q = supabase
    .from("applications")
    .select("*, subcategories(name), countries(name)")
    .order("created_at", { ascending: false });
  if (filter?.clientId) q = q.eq("client_id", filter.clientId);
  const { data: apps } = await q;
  const list = (apps ?? []) as (Application & { subcategories: { name: string } | null; countries: { name: string } | null })[];
  if (list.length === 0) return [] as AppSummary[];

  const { data: progress } = await supabase
    .from("application_progress")
    .select("application_id, percent, action_required_stages")
    .in("application_id", list.map((a) => a.id));
  const byId = new Map((progress ?? []).map((p) => [p.application_id as string, p]));

  return list.map(({ subcategories, countries, ...a }) => ({
    ...a,
    subcategory_name: subcategories?.name ?? null,
    country_name: countries?.name ?? null,
    percent: Number(byId.get(a.id)?.percent ?? 0),
    action_required: Number(byId.get(a.id)?.action_required_stages ?? 0),
  }));
}

export async function getApplication(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("*, subcategories(name), countries(name), clients(id, full_name, client_code, passport_last4, email, phone)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { data: stages } = await supabase
    .from("application_stages")
    .select("*")
    .eq("application_id", id)
    .order("position");
  return {
    app: data as Application & {
      subcategories: { name: string } | null;
      countries: { name: string } | null;
      clients: { id: string; full_name: string; client_code: string; passport_last4: string | null; email: string | null; phone: string | null } | null;
    },
    stages: (stages ?? []) as Stage[],
  };
}

export async function staffNames(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter(Boolean))] as string[];
  if (unique.length === 0) return new Map<string, string>();
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_staff_names", { p_ids: unique });
  return new Map(((data ?? []) as { id: string; full_name: string }[]).map((s) => [s.id, s.full_name]));
}

export async function referenceData() {
  const supabase = await createClient();
  const [{ data: countries }, { data: subcategories }] = await Promise.all([
    supabase.from("countries").select("*").order("sort_order"),
    supabase.from("subcategories").select("*").order("sort_order"),
  ]);
  return { countries: (countries ?? []) as Country[], subcategories: (subcategories ?? []) as Subcategory[] };
}

export async function signedUrl(bucket: "documents" | "avatars", path: string | null | undefined, seconds = 300) {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}

export async function unreadCount() {
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("is_read", false);
  return count ?? 0;
}

/** The signed-in client's category, when all of their applications share one. */
export async function clientCategory(): Promise<AppCategory | undefined> {
  const supabase = await createClient();
  const { data } = await supabase.from("applications").select("category");
  const categories = new Set((data ?? []).map((a) => a.category as AppCategory));
  return categories.size === 1 ? [...categories][0] : undefined;
}
