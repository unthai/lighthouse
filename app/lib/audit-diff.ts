import type { AuditResult, UcpGap, AuditDiff } from "./types";

/**
 * Computes the diff between a current and previous audit result.
 * Matches gaps by `field` name to determine new, resolved, and unchanged gaps.
 * This is a pure function with no server dependencies — safe for client-side use.
 */
export function computeAuditDiff(
  current: AuditResult,
  previous: AuditResult,
): AuditDiff {
  const previousFieldSet = new Set(previous.gaps.map((g) => g.field));
  const currentFieldSet = new Set(current.gaps.map((g) => g.field));

  const newGaps: UcpGap[] = current.gaps.filter(
    (g) => !previousFieldSet.has(g.field),
  );

  const resolvedGaps: UcpGap[] = previous.gaps.filter(
    (g) => !currentFieldSet.has(g.field),
  );

  const unchangedGaps: UcpGap[] = current.gaps.filter((g) =>
    previousFieldSet.has(g.field),
  );

  // Calculate breakdown deltas
  const breakdownDeltas: Record<string, number> = {};
  const currentBreakdown = current.scoreBreakdown as unknown as Record<
    string,
    { score: number; max: number }
  >;
  const previousBreakdown = previous.scoreBreakdown as unknown as Record<
    string,
    { score: number; max: number }
  >;

  for (const key of Object.keys(currentBreakdown)) {
    const currentScore = currentBreakdown[key]?.score ?? 0;
    const previousScore = previousBreakdown[key]?.score ?? 0;
    breakdownDeltas[key] = currentScore - previousScore;
  }

  return {
    scoreDelta: current.score - previous.score,
    breakdownDeltas,
    newGaps,
    resolvedGaps,
    unchangedGaps,
    previousScore: previous.score,
    previousDate: previous.analyzedAt,
  };
}
