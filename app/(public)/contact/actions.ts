"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentClient } from "@/lib/auth";
import { clientIpHash, isRateLimited, recordAttempt } from "@/lib/rate-limit";

export type ContactState = { ok?: boolean; error?: string };

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email.").max(160).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional(),
  subject: z.string().trim().max(160).optional(),
  message: z.string().trim().min(5, "Please write a short message.").max(4000),
});

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  if (formData.get("website")) return { ok: true }; // spam honeypot
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const ipHash = await clientIpHash();
  if (await isRateLimited(`contact:${ipHash}`, ipHash)) {
    return { error: "You have sent several messages recently. Please try again later or call us." };
  }

  const client = await getCurrentClient();
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").insert({
    ...parsed.data,
    email: parsed.data.email || null,
    client_id: client?.id ?? null,
  });
  await recordAttempt(`contact:${ipHash}`, ipHash, false); // counts toward a soft limit of 5 / 15 min
  if (error) return { error: "Your message could not be sent. Please try again or call us." };
  return { ok: true };
}
