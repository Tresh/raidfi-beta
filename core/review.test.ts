import { describe, it, expect } from "vitest";
import { qualityForRating, reviewIdempotencyKey, validateRatingReview, xpForRating } from "./review";

const base = { contribution_id: "11111111-1111-1111-1111-111111111111", decision: "approved", points: 10, score: 80, notes: "Good" };

describe("reviewIdempotencyKey", () => {
  it("same review gives the same key (safe retry)", () => {
    expect(reviewIdempotencyKey(base)).toBe(reviewIdempotencyKey({ ...base }));
  });
  it("a corrected score gives a new key, so the re-review runs", () => {
    expect(reviewIdempotencyKey({ ...base, score: 60 })).not.toBe(reviewIdempotencyKey(base));
  });
  it("corrected notes give a new key", () => {
    expect(reviewIdempotencyKey({ ...base, notes: "Off-topic" })).not.toBe(reviewIdempotencyKey(base));
  });

  it("maps levels 1 through 5 to the specified quality and XP values", () => {
    expect([1, 2, 3, 4, 5].map((rating) => qualityForRating(rating))).toEqual([20, 40, 60, 80, 100]);
    expect([1, 2, 3, 4, 5].map((rating) => xpForRating(rating, "approved"))).toEqual([5, 7, 10, 13, 15]);
  });

  it("gives pending and rejected contributions zero XP", () => {
    expect(xpForRating(5, "pending")).toBe(0);
    expect(xpForRating(5, "rejected")).toBe(0);
  });

  it("requires a reason for AI reviews but keeps human reasons optional", () => {
    expect(validateRatingReview({ decision: "approved", rating: 3, rater_type: "ai" })).toBe("AI ratings require a reason");
    expect(validateRatingReview({ decision: "approved", rating: 3, rater_type: "human" })).toBeNull();
    expect(validateRatingReview({ decision: "approved", rating: 3, reason: "Reason", rater_type: "ai" })).toBeNull();
  });
});
