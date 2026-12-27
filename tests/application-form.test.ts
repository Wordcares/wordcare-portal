import { describe, expect, it } from "vitest";
import { FORMS } from "../lib/application-form";
import { parseRequest } from "../lib/application-schema";
import { chatRequestSchema, recentMessages, type ChatMessage } from "../lib/chat";
import type { AppCategory } from "../lib/types";
import { applicantLink, counsellorLink } from "../lib/whatsapp";

const common = {
  full_name: "Ali Khan", phone: "0300 1234567", email: "Ali@Example.com", city: "Lahore", nationality: "Pakistani",
  destination: "Italy", service: "Other / not sure", passport_status: "no", previous_refusal: "no", message: "", consent: "on",
};
const details: Record<AppCategory, Record<string, string>> = {
  study: { last_qualification: "Bachelor's degree", grade: "3.2", year_completed: "2024", subject: "CS", intake: "", english_test: "IELTS", english_score: "", funding: "Myself" },
  visit: { travel_month: "2027-06", length_of_stay: "1 to 2 weeks", travellers: "2", occupation: "Trader", travel_history: "", host: "Friend abroad" },
  immigration: { age: "30", education: "Master's degree", occupation: "Engineer", experience_years: "0", language_test: "PTE", marital_status: "Single", children: "0", job_offer: "No", relatives_abroad: "" },
};
const categories = Object.keys(FORMS) as AppCategory[];

describe("application forms", () => {
  it.each(categories)("accepts a complete %s form without a passport", (c) => {
    const r = parseRequest(c, { ...common, ...details[c] });
    expect(r).toMatchObject({ ok: true, row: { category: c, passport_status: "no", previous_refusal: false, email: "ali@example.com", message: null } });
  });

  it.each(categories)("reports every missing required %s answer", (c) => {
    for (const q of FORMS[c].questions.filter((x) => x.required)) {
      expect(parseRequest(c, { ...common, ...details[c], [q.name]: " " })).toMatchObject({ ok: false, field: q.name, error: `Please fill in "${q.label}".` });
    }
  });

  it("keeps zero as an answer and leaves out blank optional ones", () => {
    const r = parseRequest("immigration", { ...common, ...details.immigration });
    expect(r.ok && r.row.details).toMatchObject({ children: 0, experience_years: 0 });
    expect(JSON.stringify(r)).not.toContain("relatives_abroad");
  });

  it("rejects bad input and ignores columns a visitor must not set", () => {
    const base = { ...common, ...details.study };
    expect(parseRequest("study", { ...base, consent: undefined })).toMatchObject({ ok: false, field: "consent" });
    expect(parseRequest("study", { ...base, phone: "12345" })).toMatchObject({ ok: false, field: "phone" });
    expect(parseRequest("study", { ...base, email: "nope" })).toMatchObject({ ok: false, field: "email" });
    expect(parseRequest("study", { ...base, funding: "Bribe" })).toMatchObject({ ok: false, field: "funding" });
    const r = parseRequest("study", { ...base, status: "registered", reference: "X" });
    expect(r.ok && r.row).not.toHaveProperty("status");
    expect(r.ok && r.row).not.toHaveProperty("reference");
  });
});

describe("WhatsApp links", () => {
  it("uses the right counsellor for each category", () => {
    expect(counsellorLink("study")).toContain("https://wa.me/923214115520?");
    expect(counsellorLink("visit")).toContain("https://wa.me/923331688223?");
    expect(counsellorLink("immigration", "WC-REQ-2027-00001")).toMatch(/^https:\/\/wa\.me\/923332097766\?.*WC-REQ-2027-00001/);
  });

  it("adds the country code to local applicant numbers", () => {
    expect(applicantLink("0300-1234567", "x")).toBe("https://wa.me/923001234567?text=x");
    expect(applicantLink("+44 7700 900123", "x")).toBe("https://wa.me/447700900123?text=x");
    expect(applicantLink("0092 300 1234567", "x")).toBe("https://wa.me/923001234567?text=x");
  });
});

describe("chat requests", () => {
  it("must end with a visitor question and cannot add other roles", () => {
    expect(chatRequestSchema.safeParse({ messages: [{ role: "assistant", content: "hi" }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ messages: [{ role: "system", content: "hi" }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ messages: [{ role: "user", content: "a".repeat(1001) }] }).success).toBe(false);
  });

  it("trims long chats to recent turns that start with the visitor", () => {
    const long = Array.from({ length: 41 }, (_, i): ChatMessage => ({ role: i % 2 ? "assistant" : "user", content: String(i) }));
    const recent = recentMessages(long);
    expect(recent.length).toBeLessThanOrEqual(20);
    expect(recent[0].role).toBe("user");
    expect(recent.at(-1)?.content).toBe("40");
  });
});
