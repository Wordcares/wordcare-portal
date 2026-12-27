import type { AppCategory } from "@/lib/types";

/** Counsellor WhatsApp numbers, one per category. Digits only, with country code. */
export const COUNSELLORS: Record<AppCategory, { label: string; number: string; display: string }> = {
  study: { label: "Study counsellor", number: "923214115520", display: "+92 321 4115520" },
  visit: { label: "Visit visa counsellor", number: "923331688223", display: "+92 333 1688223" },
  immigration: { label: "Immigration counsellor", number: "923332097766", display: "+92 333 2097766" },
};

/** The order used wherever a visitor picks a category. */
export const CATEGORY_ORDER: AppCategory[] = ["study", "visit", "immigration"];

export function isCategory(value: unknown): value is AppCategory {
  return typeof value === "string" && (CATEGORY_ORDER as string[]).includes(value);
}

export function whatsappLink(number: string, text: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

const TOPIC: Record<AppCategory, string> = {
  study: "studying abroad",
  visit: "a visit visa",
  immigration: "immigration",
};

export function counsellorLink(category: AppCategory, reference?: string) {
  const text = reference
    ? `Assalam o Alaikum Wordcare, I have sent the application form for ${TOPIC[category]}. My reference is ${reference}.`
    : `Assalam o Alaikum Wordcare, I need help with ${TOPIC[category]}.`;
  return whatsappLink(COUNSELLORS[category].number, text);
}

/** wa.me needs digits with a country code; Pakistani local numbers start with 0. */
export function applicantLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  return whatsappLink(digits, text);
}
