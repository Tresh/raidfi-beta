import { describe, expect, it } from "vitest";
import {
  computeReputation,
  recencyWeight,
  shrinkEvidence,
  tierForEvidence,
  type ReputationContribution,
} from "./reputation";

const now = new Date("2026-12-04T12:00:00.000Z");

function contribution(
  id: number,
  daysAgo: number,
  status: "approved" | "rejected" | "pending" = "approved",
  extra: Partial<ReputationContribution> = {},
): ReputationContribution {
  return {
    id: String(id),
    created_at: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
    status,
    rating: status === "approved" ? 5 : null,
    project_id: "project-a",
    content_type: "post",
    ...extra,
  };
}

describe("reputation scoring", () => {
  it("shrinks three top-quality items to 68.75 rather than 100", () => {
    expect(shrinkEvidence([{ value: 100 }, { value: 100 }, { value: 100 }])).toBe(68.75);
  });

  it("uses the approved weights and a neutral 50 baseline", () => {
    const result = computeReputation({ contributions: [], now });
    expect(result.pillars.map(({ key, weight, value }) => [key, weight, value])).toEqual([
      ["consistency", 0.3, 50],
      ["quality", 0.25, 50],
      ["reliability", 0.2, 50],
      ["depth", 0.15, 50],
      ["breadth", 0.1, 50],
    ]);
    expect(result.score).toBe(500);
    expect(result.tier.name).toBe("Unverified");
  });

  it("keeps full weight through day 30 and halves by day 120", () => {
    expect(recencyWeight(new Date(now.getTime() - 30 * 86_400_000), now)).toBe(1);
    expect(recencyWeight(new Date(now.getTime() - 120 * 86_400_000), now)).toBe(0.5);
  });

  it("caps depth and consistency evidence at five accepted items per week while retaining quality and XP inputs", () => {
    const rows = Array.from({ length: 6 }, (_, index) => contribution(index, 1, "approved", { rating: 5 }));
    const result = computeReputation({ contributions: rows, now });
    const depth = result.pillars.find((pillar) => pillar.key === "depth");
    const quality = result.pillars.find((pillar) => pillar.key === "quality");
    const consistency = result.pillars.find((pillar) => pillar.key === "consistency");
    expect(depth?.evidenceCount).toBe(5);
    expect(quality?.evidenceCount).toBe(6);
    expect(consistency?.evidenceCount).toBe(1);
    expect(result.countedItems.filter((item) => item.countedFor.includes("depth"))).toHaveLength(5);
    expect(result.countedItems.every((item) => item.earnedXp === 15)).toBe(true);
  });

  it("uses distinct projects and content types for breadth", () => {
    const rows = [
      contribution(1, 1, "approved", { project_id: "project-a", content_type: "Post" }),
      contribution(2, 2, "approved", { project_id: "project-b", content_type: "video" }),
      contribution(3, 3, "approved", { project_id: "project-b", content_type: "video" }),
    ];
    const breadth = computeReputation({ contributions: rows, now }).pillars.find((pillar) => pillar.key === "breadth");
    expect(breadth?.evidenceCount).toBe(4);
  });

  it("reports reliability as not enough data until three items are reviewed", () => {
    expect(computeReputation({ contributions: [contribution(1, 1)], now }).reliabilityEnoughData).toBe(false);
    expect(computeReputation({
      contributions: [contribution(1, 1), contribution(2, 2), contribution(3, 3, "rejected")],
      now,
    }).reliabilityEnoughData).toBe(true);
  });

  it("does not use legacy XP, manual scores, referrals, or Telegram linking as score inputs", () => {
    const base = [contribution(1, 1, "approved", { rating: 4 })];
    const first = computeReputation({ contributions: base, now, referralCount: 0, telegramLinked: false });
    const second = computeReputation({
      contributions: [{ ...base[0], points_earned: 9000, manual_score: 20, ai_score: 20 }],
      now,
      referralCount: 999,
      telegramLinked: true,
    });
    expect(second.score).toBe(first.score);
    expect(second.pillars).toEqual(first.pillars);
  });

  it("has no 200-item history cap", () => {
    const rows = Array.from({ length: 250 }, (_, index) => contribution(index, 1, "approved"));
    expect(computeReputation({ contributions: rows, now }).approvedCount).toBe(250);
  });

  it("marks inactive and dormant states and requires three recent acceptances to return", () => {
    expect(computeReputation({ contributions: [contribution(1, 45)], now }).activityState).toBe("inactive");
    expect(computeReputation({ contributions: [contribution(1, 100)], now }).activityState).toBe("dormant");
    const afterGap = [contribution(1, 100), contribution(2, 10)];
    expect(computeReputation({ contributions: afterGap, now }).activityState).toBe("dormant");
    const returned = [contribution(1, 100), contribution(2, 10), contribution(3, 8), contribution(4, 6)];
    expect(computeReputation({ contributions: returned, now }).activityState).toBe("active");
  });

  it("applies score thresholds and all evidence gates without allowing a score to skip a tier", () => {
    const evidence = (acceptedCount: number, activeWeeks: number, reliability = 1) => ({
      acceptedCount,
      activeWeeks,
      reliability,
      reviewedCount: acceptedCount,
      activityState: "active" as const,
      confirmedSlashesLast90Days: 0,
    });
    expect(tierForEvidence(149, evidence(60, 12)).name).toBe("Unverified");
    expect(tierForEvidence(900, evidence(3, 1)).name).toBe("Emerging");
    expect(tierForEvidence(350, evidence(10, 4)).name).toBe("Established");
    expect(tierForEvidence(600, evidence(25, 8, 0.7)).name).toBe("Trusted");
    expect(tierForEvidence(820, evidence(60, 12, 0.8)).name).toBe("Core");
    expect(tierForEvidence(820, { ...evidence(60, 12, 0.8), confirmedSlashesLast90Days: 1 }).name).toBe("Trusted");
    expect(tierForEvidence(820, { ...evidence(60, 12), activityState: "dormant" }).name).toBe("Unverified");
  });
});