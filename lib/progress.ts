import type { StageStatus } from "./types";

export type StageForProgress = { status: StageStatus; weight: number | string };

/**
 * Mirrors the SQL view public.application_progress:
 *  - completed stages contribute their weight
 *  - pending / in-progress / on-hold / action-required / rejected contribute 0
 *  - not-applicable stages are removed from the total (weights re-normalised)
 */
export function calculateProgress(stages: StageForProgress[]) {
  let total = 0;
  let done = 0;
  let applicable = 0;
  let completed = 0;
  for (const s of stages) {
    const w = Number(s.weight) || 0;
    if (s.status === "not_applicable") continue;
    applicable += 1;
    total += w;
    if (s.status === "completed") {
      done += w;
      completed += 1;
    }
  }
  const percent = total === 0 ? 0 : Math.round((100 * done) / total);
  return { percent, totalWeight: total, completedWeight: done, applicable, completed };
}

/** Share of the overall progress one stage represents (for the breakdown table). */
export function stageShare(stage: StageForProgress, stages: StageForProgress[]) {
  if (stage.status === "not_applicable") return 0;
  const total = stages.reduce((sum, s) => (s.status === "not_applicable" ? sum : sum + (Number(s.weight) || 0)), 0);
  return total === 0 ? 0 : (100 * (Number(stage.weight) || 0)) / total;
}
