// Idempotency key for a review action. Score, points and notes are part of the key,
// so a corrected re-review is a new request and returns the new result.
export interface ReviewInput {
  contribution_id: string;
  decision: string;
  rating?: number | null;
  rater_type?: "human" | "ai";
  points?: number;
  score?: number;
  notes?: string;
}

export type ReviewDecision = "approved" | "rejected";
export type RaterType = "human" | "ai";

export function isRatingLevel(value: unknown): value is 1 | 2 | 3 | 4 | 5 {
  return Number.isInteger(value) && typeof value === "number" && value >= 1 && value <= 5;
}

export function qualityForRating(rating: number): number {
  if (!isRatingLevel(rating)) throw new RangeError("rating must be an integer from 1 to 5");
  return rating * 20;
}

export function xpForRating(rating: number | null | undefined, decision: string): number {
  if (decision !== "approved" || !isRatingLevel(rating)) return 0;
  return [0, 5, 7, 10, 13, 15][rating] ?? 0;
}

export function validateRatingReview(input: {
  decision: unknown;
  rating?: unknown;
  reason?: unknown;
  rater_type?: unknown;
}): string | null {
  if (input.decision !== "approved" && input.decision !== "rejected") {
    return "decision must be approved or rejected";
  }
  if (input.rater_type !== "human" && input.rater_type !== "ai") {
    return "rater_type must be human or ai";
  }
  if (input.decision === "approved" && !isRatingLevel(input.rating)) {
    return "approved contributions require a rating from 1 to 5";
  }
  if (input.decision === "rejected" && input.rating !== undefined && input.rating !== null) {
    return "rejected contributions cannot receive a rating";
  }
  if (input.rater_type === "ai" && (typeof input.reason !== "string" || input.reason.trim().length === 0)) {
    return "AI ratings require a reason";
  }
  if (input.reason !== undefined && (typeof input.reason !== "string" || input.reason.length > 2000)) {
    return "reason must be text with at most 2000 characters";
  }
  return null;
}

function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function reviewIdempotencyKey(r: ReviewInput): string {
  const payload = JSON.stringify([
    r.decision,
    r.rating ?? null,
    r.rater_type ?? null,
    r.points ?? null,
    r.score ?? null,
    r.notes ?? "",
  ]);
  return `mcp-${r.contribution_id}-${r.decision}-${fnv1a(payload)}`;
}
