import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AppCategory } from "@/lib/types";

export type PublicOptions = {
  countries: string[];
  services: Record<AppCategory, string[]>;
  documents: Record<AppCategory, { name: string; required: boolean }[]>;
};

const TTL_MS = 5 * 60_000;
let cached: { at: number; value: PublicOptions } | null = null;

/**
 * Active countries, services and document checklists from Admin > Settings.
 * Visitors cannot read these tables, so the server reads them and shares only the names.
 */
export async function publicOptions(): Promise<PublicOptions> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.value;
  const db = createAdminClient();
  const [countries, subcategories, documents] = await Promise.all([
    db.from("countries").select("name").eq("is_active", true).order("sort_order"),
    db.from("subcategories").select("category, name").eq("is_active", true).order("sort_order"),
    db.from("document_templates").select("category, name, is_required").order("position"),
  ]);
  const value: PublicOptions = {
    countries: (countries.data ?? []).map((c) => c.name as string),
    services: { study: [], visit: [], immigration: [] },
    documents: { study: [], visit: [], immigration: [] },
  };
  for (const s of subcategories.data ?? []) value.services[s.category as AppCategory].push(s.name as string);
  for (const d of documents.data ?? []) {
    value.documents[d.category as AppCategory].push({ name: d.name as string, required: Boolean(d.is_required) });
  }
  const error = countries.error ?? subcategories.error ?? documents.error;
  if (error) console.error("[public-options] Could not load some lists", error.message);
  else cached = { at: Date.now(), value };
  return value;
}
