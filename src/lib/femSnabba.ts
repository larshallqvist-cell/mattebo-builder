export { complete } from "../../supabase/functions/_shared/femSnabba";
export type { Answer, Question, Figure, PublicPack, Pack, Round, Submission, Marking } from "../../supabase/functions/_shared/femSnabba";

/** An open round takes precedence, even when it has no submission yet. */
export function responseForRound<T extends { round_id: string }>(
  responses: readonly T[], activeId: string | null, closedId: string | null,
): T | null {
  const roundId = activeId ?? closedId;
  return roundId === null ? null : responses.find((r) => r.round_id === roundId) ?? null;
}