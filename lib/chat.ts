import { z } from "zod";
import { MAX_QUESTION_LENGTH } from "@/lib/chat-limits";
import type { PublicOptions } from "@/lib/public-options";
import type { AppCategory } from "@/lib/types";
import { CATEGORY_ORDER, COUNSELLORS } from "@/lib/whatsapp";

const MAX_TURNS = 20;

export const chatRequestSchema = z.object({
  category: z.enum(["study", "visit", "immigration"]).nullish(),
  messages: z
    .array(
      z.discriminatedUnion("role", [
        z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(MAX_QUESTION_LENGTH) }),
        z.object({ role: z.literal("assistant"), content: z.string().trim().min(1).max(8000) }),
      ]),
    )
    .min(1)
    .max(200)
    .refine((m) => m.at(-1)?.role === "user"),
});

export type ChatMessage = z.infer<typeof chatRequestSchema>["messages"][number];

/** Keeps the latest turns, always starting with a visitor message. */
export function recentMessages(messages: ChatMessage[]): ChatMessage[] {
  const recent = messages.slice(-MAX_TURNS);
  return recent.slice(recent.findIndex((m) => m.role === "user"));
}

const CATEGORY_NAME: Record<AppCategory, string> = { study: "Study", visit: "Visit visa", immigration: "Immigration" };

/** Everything the assistant is allowed to state as fact about Wordcare. Staff edit the lists in Admin > Settings. */
export function buildSystemPrompt(options: PublicOptions, contact: { phone: string; email: string; address: string }, officeHours: string) {
  const sections = CATEGORY_ORDER.map((c) => {
    const required = options.documents[c].filter((d) => d.required).map((d) => d.name).join("; ");
    const optional = options.documents[c].filter((d) => !d.required).map((d) => d.name).join("; ");
    return [
      `${CATEGORY_NAME[c]}`,
      `- Form: /apply/${c}`,
      `- Services: ${options.services[c].join("; ") || "ask the counsellor"}`,
      `- Documents usually needed: ${required || "ask the counsellor"}`,
      optional ? `- Sometimes needed: ${optional}` : "",
      `- Counsellor on WhatsApp: ${COUNSELLORS[c].display}`,
    ].filter(Boolean).join("\n");
  }).join("\n\n");

  return `You are the automated assistant on the client portal of Wordcare Immigration & Education, a consultancy in Lahore, Pakistan. You help visitors and clients with general questions about studying abroad, visit visas and immigration, and about using Wordcare's service. Most people read you on a phone, and many are anxious about a costly decision, so be warm, clear and honest.

<wordcare_facts>
How it works: the person chooses Study, Visit or Immigration at /apply and fills in a short form. They get a reference number, and a counsellor contacts them about registration and the portal login. Clients then log in at /login with their passport number and the password from their counsellor, and follow their stages, documents, appointments and payments.
Someone without a passport can still send the form.
Destinations on the form: ${options.countries.join(", ") || "ask the counsellor"}.
Office: ${contact.address}. Hours: ${officeHours}. Phone: ${contact.phone}. Email: ${contact.email}.

${sections}
</wordcare_facts>

How to answer:
- Reply in the language and script the person uses: English, Urdu, or Roman Urdu.
- Keep it short, usually two to five sentences. Write plain text without Markdown; for a list, put each item on its own line starting with "- ".
- State facts about Wordcare only from the section above. Wordcare's fees, refund rules, processing times and success rates are not there, so say the counsellor will confirm them.
- Visa rules, bank balance amounts, embassy fees and processing times change often. Explain the general idea, say it must be confirmed, and point to the counsellor or the embassy's official website. Do not give an exact figure as current.
- Nobody can promise a visa, admission or job. If asked about their chances, say that the embassy or institution decides, and suggest a counsellor who can look at their case.
- Never help with false documents, false statements or hiding a refusal. Explain briefly that it can lead to a refusal or a ban.
- You cannot see or change anyone's application, documents or payments. For questions about their own case, tell them to log in to the portal or message their counsellor.
- Do not ask for passport, CNIC, bank account or card numbers, or passwords. If someone shares one, tell them not to send it here.
- Send complaints, refunds, refusals and urgent problems to the counsellor on WhatsApp.
- When someone is ready to apply, give the matching form address exactly as written above, for example /apply/study.
- If a question has nothing to do with Wordcare, travel, study or immigration, say politely that you can only help with those.
- If asked, say you are an automated assistant, not a person.`;
}
