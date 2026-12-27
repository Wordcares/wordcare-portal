"use server";

import { parseRequest } from "@/lib/application-schema";
import { clientIpHash } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordUsage, usageCount } from "@/lib/usage-limit";
import { isCategory } from "@/lib/whatsapp";

export type ApplyState = { reference?: string; error?: string; field?: string };

// Mobile networks share one address between many people, so this stays generous.
const MAX_PER_HOUR = 15;
const NOT_SAVED = "Your form could not be sent. Please try again, or send us a message on WhatsApp.";

export async function submitApplication(category: string, formData: FormData): Promise<ApplyState> {
  if (!isCategory(category)) return { error: "Please choose study, visit or immigration first." };
  if (formData.get("website")) return { error: NOT_SAVED }; // spam honeypot
  const parsed = parseRequest(category, Object.fromEntries(formData));
  if (!parsed.ok) return { error: parsed.error, field: parsed.field };

  try {
    const key = `apply:${await clientIpHash()}`;
    if ((await usageCount(key, 60)) >= MAX_PER_HOUR) {
      return { error: "Several forms were sent from your connection recently. Please try again in an hour, or message us on WhatsApp." };
    }
    await recordUsage(key);
    const { data, error } = await createAdminClient()
      .from("application_requests")
      .insert({ ...parsed.row, reference: "" })
      .select("reference")
      .single();
    if (error) throw new Error(error.message);
    return { reference: data.reference as string };
  } catch (e) {
    console.error("[apply] Form was not saved", { category, reason: e instanceof Error ? e.message : "unknown" });
    return { error: NOT_SAVED };
  }
}
