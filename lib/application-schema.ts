import { z } from "zod";
import { FORMS, type Question } from "@/lib/application-form";
import type { AppCategory } from "@/lib/types";

const text = (label: string, max = 120) => z.string().trim().min(1, `Please fill in "${label}".`).max(max, `"${label}" is too long.`);
const isBlank = (v: unknown) => v === undefined || (typeof v === "string" && v.trim() === "");

function questionSchema(q: Question): z.ZodType {
  let schema: z.ZodType;
  if (q.type === "select") {
    schema = z.enum(q.options as [string, ...string[]], `Please choose an answer for "${q.label}".`);
  } else if (q.type === "number") {
    const message = `Please enter a number from ${q.min} to ${q.max} for "${q.label}".`;
    schema = z.coerce.number(message).int(message).min(q.min!, message).max(q.max!, message);
  } else if (q.type === "month") {
    schema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, `Please choose a month for "${q.label}", for example 2027-09.`);
  } else {
    schema = text(q.label, 200);
  }
  return q.required
    ? z.any().refine((v) => !isBlank(v), { message: `Please fill in "${q.label}".`, abort: true }).pipe(schema)
    : z.preprocess((v) => (isBlank(v) ? undefined : v), schema.optional());
}

const commonSchema = z.object({
  full_name: text("Full name").min(2, "Please enter your full name."),
  phone: z.string().trim().regex(/^\+?[\d\s()-]+$/, "Please enter a valid WhatsApp number.")
    .refine((v) => { const n = v.replace(/\D/g, "").length; return n >= 10 && n <= 15; }, "Please enter your full WhatsApp number, for example 0300 1234567."),
  email: z.string().trim().toLowerCase().max(160).pipe(z.email("Please enter a valid email address.")),
  city: text("City", 80),
  nationality: text("Nationality", 80),
  destination: text("Destination country", 80),
  service: text("Service", 120),
  passport_status: z.enum(["yes", "applied", "no"], "Please tell us if you have a passport."),
  previous_refusal: z.enum(["yes", "no"], "Please tell us if you have had a visa refusal."),
  message: z.string().trim().max(2000, "Your message is too long.").optional(),
  consent: z.literal("on", "Please accept the terms and privacy policy to continue."),
});

export type ParsedRequest =
  | { ok: true; row: Record<string, unknown> }
  | { ok: false; error: string; field?: string };

/** Validates one submitted form and returns the row to save. */
export function parseRequest(category: AppCategory, input: Record<string, unknown>): ParsedRequest {
  const questions = FORMS[category].questions;
  const detailSchema = z.object(Object.fromEntries(questions.map((q) => [q.name, questionSchema(q)])));
  const common = commonSchema.safeParse(input);
  const details = detailSchema.safeParse(input);
  const issue = common.error?.issues[0] ?? details.error?.issues[0];
  if (!common.success || !details.success) {
    return { ok: false, error: issue?.message ?? "Please check the form.", field: issue?.path[0]?.toString() };
  }
  const { consent: _consent, previous_refusal, message, ...rest } = common.data;
  return {
    ok: true,
    row: {
      ...rest,
      category,
      previous_refusal: previous_refusal === "yes",
      message: message || null,
      details: details.data,
      consent_at: new Date().toISOString(),
    },
  };
}
