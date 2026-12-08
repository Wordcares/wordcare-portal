import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Passport numbers are normalised the same way everywhere:
 * upper-case, letters and digits only (spaces, dashes, dots removed).
 */
export function normalizePassport(raw: string): string {
  return raw.normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isPlausiblePassport(normalized: string): boolean {
  return /^[A-Z0-9]{5,20}$/.test(normalized);
}

/**
 * Keyed hash (HMAC-SHA256) used to look a client up by passport number.
 * The passport number itself is never used as a credential, and without
 * PASSPORT_HASH_SECRET the hash cannot be reversed by guessing.
 */
export function hashPassport(normalized: string, secret = process.env.PASSPORT_HASH_SECRET): string {
  if (!secret || secret.length < 32) {
    throw new Error("PASSPORT_HASH_SECRET is missing or shorter than 32 characters");
  }
  return createHmac("sha256", secret).update(`passport:${normalized}`).digest("hex");
}

export function hashIdentifier(value: string, secret = process.env.PASSPORT_HASH_SECRET): string {
  if (!secret) throw new Error("PASSPORT_HASH_SECRET is missing");
  return createHmac("sha256", secret).update(`id:${value.toLowerCase()}`).digest("hex");
}

export function last4(normalized: string): string {
  return normalized.slice(-4);
}

/** "********1234" – the only form shown on screen. */
export function maskPassport(last4Chars?: string | null): string {
  return last4Chars ? `********${last4Chars}` : "Not on file";
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
