import { describe, expect, it } from "vitest";
import { calculateProgress, stageShare } from "../lib/progress";

describe("calculateProgress", () => {
  it("counts only completed stages, weighted", () => {
    const r = calculateProgress([
      { status: "completed", weight: 1 },
      { status: "completed", weight: 3 },
      { status: "in_progress", weight: 2 },
      { status: "pending", weight: 4 },
    ]);
    expect(r.percent).toBe(40); // 4 / 10
  });

  it("excludes Not Applicable stages and re-normalises", () => {
    const r = calculateProgress([
      { status: "completed", weight: 1 },
      { status: "not_applicable", weight: 5 },
      { status: "pending", weight: 1 },
    ]);
    expect(r.percent).toBe(50);
    expect(r.applicable).toBe(2);
  });

  it("rejected, on-hold and action-required do not count as completed", () => {
    const r = calculateProgress([
      { status: "rejected", weight: 1 },
      { status: "on_hold", weight: 1 },
      { status: "action_required", weight: 1 },
      { status: "completed", weight: 1 },
    ]);
    expect(r.percent).toBe(25);
  });

  it("is 0 with no stages or only N/A stages", () => {
    expect(calculateProgress([]).percent).toBe(0);
    expect(calculateProgress([{ status: "not_applicable", weight: 1 }]).percent).toBe(0);
  });

  it("matches the database test case: 5 of 22 weight = 23%", () => {
    const stages = [
      ...Array.from({ length: 5 }, () => ({ status: "completed" as const, weight: 1 })),
      { status: "in_progress" as const, weight: 1 },
      ...Array.from({ length: 10 }, () => ({ status: "pending" as const, weight: 1 })),
      { status: "pending" as const, weight: 3 },
      { status: "pending" as const, weight: 3 },
      { status: "not_applicable" as const, weight: 9 },
    ];
    expect(calculateProgress(stages).percent).toBe(23);
  });

  it("stage share sums to 100 across applicable stages", () => {
    const stages = [
      { status: "completed" as const, weight: 2 },
      { status: "pending" as const, weight: 3 },
      { status: "not_applicable" as const, weight: 5 },
    ];
    const sum = stages.reduce((s, st) => s + stageShare(st, stages), 0);
    expect(Math.round(sum)).toBe(100);
  });
});
