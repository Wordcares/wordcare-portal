import { describe, expect, it } from "vitest";
import { hashPassport, isPlausiblePassport, maskPassport, normalizePassport } from "../lib/passport";

const SECRET = "test-secret-that-is-at-least-32-characters-long";

describe("passport handling", () => {
  it("normalises case, spaces and punctuation the same way", () => {
    expect(normalizePassport(" ab 123-4567 ")).toBe("AB1234567");
    expect(normalizePassport("ab.123.4567")).toBe("AB1234567");
  });

  it("validates plausible passport numbers", () => {
    expect(isPlausiblePassport("AB1234567")).toBe(true);
    expect(isPlausiblePassport("AB1")).toBe(false);
    expect(isPlausiblePassport("")).toBe(false);
  });

  it("hashes deterministically and never returns the passport number", () => {
    const a = hashPassport(normalizePassport("ab 1234567"), SECRET);
    const b = hashPassport(normalizePassport("AB-1234567"), SECRET);
    expect(a).toBe(b);
    expect(a).not.toContain("1234567");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("different secrets give different hashes", () => {
    expect(hashPassport("AB1234567", SECRET)).not.toBe(hashPassport("AB1234567", `${SECRET}x`));
  });

  it("refuses to run without a strong secret", () => {
    expect(() => hashPassport("AB1234567", "short")).toThrow();
  });

  it("masks for display", () => {
    expect(maskPassport("4567")).toBe("********4567");
    expect(maskPassport(null)).toBe("Not on file");
  });
});
