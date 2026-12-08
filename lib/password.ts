import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

/** Readable temporary password, e.g. "Wc-7Kp4-Rm9x-Q2" (no look-alike characters). */
export function generateTempPassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return `Wc-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}${(bytes[0]! % 9) + 1}`;
}
