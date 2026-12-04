import { qualityForRating, xpForRating } from "./review";

export const REPUTATION_FORMULA_VERSION = "1.3";
export const SHRINKAGE_K = 5;
const NEUTRAL = 50;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ActivityState = "active" | "inactive" | "dormant";

export interface ReputationContribution {
  id?: string;
  created_at: string;
  status: string;
  rating?: number | null;
  points_earned?: number;
  manual_score?: number | null;
  ai_score?: number | null;
  content_type?: string | null;
  project_id?: string | null;
  post_url?: string | null;
}

export interface ReputationInput {
  contributions: ReputationContribution[];
  telegramLinked?: boolean;
  referralCount?: number;
  accountCreatedAt?: string | null;
  confirmedSlashesLast90Days?: number;
  now?: Date;
}

export interface Pillar {
  key: string;
  label: string;
  description: string;
  value: number; // 0-100
  weight: number;
  evidenceCount: number;
}

export interface ReputationResult {
  score: number; // 0-1000
  tier: ReputationTier;
  pillars: Pillar[];
  activeWeeks: number;
  currentStreakWeeks: number;
  approvalRate: number;
  avgQuality: number;
  approvedCount: number;
  totalCount: number;
  reviewedCount: number;
  reliabilityEnoughData: boolean;
  activityState: ActivityState;
  formulaVersion: string;
  countedItems: CountedItem[];
}

export interface CountedItem {
  id: string | null;
  created_at: string;
  status: string;
  rating: number | null;
  earnedXp: number;
  countedFor: Array<"quality" | "reliability" | "depth" | "consistency" | "breadth">;
  ageWeight: number;
}

export interface ReputationTier {
  name: string;
  min: number;
  blurb: string;
}

export const TIERS: ReputationTier[] = [
  { name: "Unverified", min: 0, blurb: "Not enough contribution history to establish a signal." },
  { name: "Emerging", min: 150, blurb: "Early contribution history forming. Consistency is the next step." },
  { name: "Established", min: 350, blurb: "Reliable participation with a measurable contribution record." },
  { name: "Trusted", min: 600, blurb: "Sustained, high-quality contribution across a long window." },
  { name: "Core", min: 820, blurb: "Top-tier behavioral reliability. A proven long-term contributor." },
];

export function tierFor(score: number): ReputationTier {
  return [...TIERS].reverse().find((t) => score >= t.min) ?? TIERS[0];
}

export interface TierEvidence {
  acceptedCount: number;
  activeWeeks: number;
  reliability: number;
  reviewedCount: number;
  activityState: ActivityState;
  confirmedSlashesLast90Days: number;
}

export function tierForEvidence(score: number, evidence: TierEvidence): ReputationTier {
  if (evidence.activityState === "dormant") return TIERS[0];
  const qualified = (name: string) => {
    if (name === "Core") {
      return evidence.acceptedCount >= 60 && evidence.activeWeeks >= 12 &&
        evidence.reviewedCount >= 3 && evidence.reliability >= 0.8 &&
        evidence.confirmedSlashesLast90Days === 0;
    }
    if (name === "Trusted") {
      return evidence.acceptedCount >= 25 && evidence.activeWeeks >= 8 &&
        evidence.reviewedCount >= 3 && evidence.reliability >= 0.7;
    }
    if (name === "Established") return evidence.acceptedCount >= 10 && evidence.activeWeeks >= 4;
    if (name === "Emerging") return evidence.acceptedCount >= 3;
    return true;
  };
  return [...TIERS].reverse().find((tier) => score >= tier.min && qualified(tier.name)) ?? TIERS[0];
}

export function recencyWeight(createdAt: string | Date, now: Date): number {
  const timestamp = createdAt instanceof Date ? createdAt.getTime() : Date.parse(createdAt);
  if (!Number.isFinite(timestamp) || timestamp > now.getTime()) return 0;
  const ageDays = (now.getTime() - timestamp) / DAY_MS;
  if (ageDays <= 30) return 1;
  return Math.pow(0.5, (ageDays - 30) / 90);
}

export function shrinkEvidence(
  values: Array<{ value: number; weight?: number }>,
  k = SHRINKAGE_K,
): number {
  const valid = values.filter((item) => Number.isFinite(item.value) && (item.weight ?? 1) > 0);
  const evidenceWeight = valid.reduce((sum, item) => sum + (item.weight ?? 1), 0);
  const evidenceSum = valid.reduce((sum, item) => sum + item.value * (item.weight ?? 1), 0);
  return (evidenceSum + k * NEUTRAL) / (evidenceWeight + k);
}

function utcWeekStart(date: Date): number {
  const day = (date.getUTCDay() + 6) % 7;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - day);
}

function ageWeightForWeek(weekStart: number, now: Date): number {
  return recencyWeight(new Date(weekStart + 6 * DAY_MS), now);
}

function activityStateFor(accepted: ReputationContribution[], now: Date): ActivityState {
  const ordered = accepted
    .map((item) => ({ item, time: Date.parse(item.created_at) }))
    .filter((entry) => Number.isFinite(entry.time) && entry.time <= now.getTime())
    .sort((a, b) => a.time - b.time);
  if (ordered.length === 0) return "active";

  let lastDormantGapEnd = -1;
  for (let index = 1; index < ordered.length; index++) {
    if (ordered[index].time - ordered[index - 1].time >= 90 * DAY_MS) {
      lastDormantGapEnd = index;
    }
  }
  if (lastDormantGapEnd >= 0) {
    const recentAfterGap = ordered.filter((entry, index) =>
      index >= lastDormantGapEnd && entry.time >= now.getTime() - 30 * DAY_MS
    ).length;
    if (recentAfterGap < 3) return "dormant";
    return "active";
  }

  const age = now.getTime() - ordered[ordered.length - 1].time;
  if (age >= 90 * DAY_MS) return "dormant";
  if (age >= 30 * DAY_MS) return "inactive";
  return "active";
}

export function computeReputation(input: ReputationInput): ReputationResult {
  const now = input.now ?? new Date();
  const all = input.contributions ?? [];
  const validRows = all.filter((row) => {
    const created = Date.parse(row.created_at);
    return Number.isFinite(created) && created <= now.getTime();
  });
  const accepted = validRows.filter((item) => item.status === "approved");
  const reviewed = validRows.filter((item) => item.status === "approved" || item.status === "rejected");
  const approvedCount = accepted.length;
  const reviewedCount = reviewed.length;
  const approvalRate = reviewedCount > 0 ? approvedCount / reviewedCount : 0;

  const acceptedByWeek = new Map<number, ReputationContribution[]>();
  for (const item of accepted) {
    const key = utcWeekStart(new Date(item.created_at));
    const bucket = acceptedByWeek.get(key) ?? [];
    bucket.push(item);
    acceptedByWeek.set(key, bucket);
  }

  const countedFor = new Map<ReputationContribution, Set<CountedItem["countedFor"][number]>>();
  const mark = (item: ReputationContribution, pillar: CountedItem["countedFor"][number]) => {
    const current = countedFor.get(item) ?? new Set<CountedItem["countedFor"][number]>();
    current.add(pillar);
    countedFor.set(item, current);
  };

  const qualityEvidence: Array<{ value: number; weight: number }> = [];
  const depthEvidence: Array<{ value: number; weight: number }> = [];
  const consistencyEvidence: Array<{ value: number; weight: number }> = [];
  const reliabilityEvidence: Array<{ value: number; weight: number }> = [];
  const breadthDates = new Map<string, number>();

  for (const item of accepted) {
    const weight = recencyWeight(item.created_at, now);
    if (typeof item.rating === "number" && Number.isInteger(item.rating) && item.rating >= 1 && item.rating <= 5) {
      qualityEvidence.push({ value: qualityForRating(item.rating), weight });
      mark(item, "quality");
    }
    reliabilityEvidence.push({ value: 100, weight });
    mark(item, "reliability");
    if (item.project_id) {
      const key = `project:${item.project_id}`;
      breadthDates.set(key, Math.max(breadthDates.get(key) ?? 0, Date.parse(item.created_at)));
      mark(item, "breadth");
    }
    if (item.content_type?.trim()) {
      const key = `content:${item.content_type.trim().toLowerCase()}`;
      breadthDates.set(key, Math.max(breadthDates.get(key) ?? 0, Date.parse(item.created_at)));
      mark(item, "breadth");
    }
  }
  for (const item of reviewed) {
    if (item.status === "rejected") {
      reliabilityEvidence.push({ value: 0, weight: recencyWeight(item.created_at, now) });
      mark(item, "reliability");
    }
  }

  const countedDepth: ReputationContribution[] = [];
  for (const [week, items] of acceptedByWeek) {
    const chronological = [...items].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    const counted = chronological.slice(0, 5);
    countedDepth.push(...counted);
    for (const item of counted) mark(item, "depth");
    const latest = chronological[chronological.length - 1];
    const consistencyWeight = ageWeightForWeek(week, now);
    if (latest && consistencyWeight > 0) {
      consistencyEvidence.push({ value: 100, weight: consistencyWeight });
      for (const item of counted) mark(item, "consistency");
    }
    for (const item of counted) {
      depthEvidence.push({ value: 100, weight: recencyWeight(item.created_at, now) });
    }
  }

  const breadthEvidence = [...breadthDates.values()].map((timestamp) => ({
    value: 100,
    weight: recencyWeight(new Date(timestamp), now),
  }));
  const quality = shrinkEvidence(qualityEvidence);
  const consistency = shrinkEvidence(consistencyEvidence);
  const reliability = shrinkEvidence(reliabilityEvidence);
  const depth = shrinkEvidence(depthEvidence);
  const breadth = shrinkEvidence(breadthEvidence);
  const activeWeeks = acceptedByWeek.size;

  const currentWeek = utcWeekStart(now);
  let currentStreakWeeks = 0;
  for (let offset = 0; offset < activeWeeks + 1; offset++) {
    if (acceptedByWeek.has(currentWeek - offset * WEEK_MS)) currentStreakWeeks++;
    else if (offset > 0) break;
  }

  const pillars: Pillar[] = [
    { key: "consistency", label: "Consistency", description: "Weeks with accepted work.", value: consistency, weight: 0.3, evidenceCount: consistencyEvidence.length },
    { key: "quality", label: "Quality", description: "Ratings on accepted work.", value: quality, weight: 0.25, evidenceCount: qualityEvidence.length },
    { key: "reliability", label: "Reliability", description: "Accepted work divided by reviewed work.", value: reliability, weight: 0.2, evidenceCount: reliabilityEvidence.length },
    { key: "depth", label: "Depth", description: "Accepted work, capped at five items per week.", value: depth, weight: 0.15, evidenceCount: depthEvidence.length },
    { key: "breadth", label: "Breadth", description: "Distinct projects and content types.", value: breadth, weight: 0.1, evidenceCount: breadthEvidence.length },
  ];

  const score = Math.round(pillars.reduce((sum, pillar) => sum + pillar.value * pillar.weight, 0) * 10);
  const activityState = activityStateFor(accepted, now);
  const tier = tierForEvidence(score, {
    acceptedCount: approvedCount,
    activeWeeks,
    reliability: approvalRate,
    reviewedCount,
    activityState,
    confirmedSlashesLast90Days: Math.max(0, input.confirmedSlashesLast90Days ?? 0),
  });
  const ratings = accepted
    .filter((item) => typeof item.rating === "number" && Number.isInteger(item.rating) && item.rating >= 1 && item.rating <= 5)
    .map((item) => item.rating as number);
  const avgQuality = ratings.length
    ? ratings.reduce((sum, rating) => sum + qualityForRating(rating) / 5, 0) / ratings.length
    : 0;

  const countedItems = validRows.map((item): CountedItem => ({
    id: item.id ?? null,
    created_at: item.created_at,
    status: item.status,
    rating: typeof item.rating === "number" ? item.rating : null,
    earnedXp: xpForRating(item.rating, item.status),
    countedFor: [...(countedFor.get(item) ?? new Set())],
    ageWeight: recencyWeight(item.created_at, now),
  }));

  return {
    score,
    tier,
    pillars,
    activeWeeks,
    currentStreakWeeks,
    approvalRate,
    avgQuality,
    approvedCount,
    totalCount: validRows.length,
    reviewedCount,
    reliabilityEnoughData: reviewedCount >= 3,
    activityState,
    formulaVersion: REPUTATION_FORMULA_VERSION,
    countedItems,
  };
}

/** Weekly buckets for trend charts. */
export function weeklySeries(
  contributions: { created_at: string; status: string; points_earned: number }[],
  weeksBack = 12
) {
  const now = new Date();
  const buckets = Array.from({ length: weeksBack }, (_, i) => ({
    label: i === 0 ? "This wk" : `-${i}w`,
    index: weeksBack - 1 - i,
    contributions: 0,
    xp: 0,
  })).reverse();

  contributions.forEach((c) => {
    const idx = Math.floor((now.getTime() - new Date(c.created_at).getTime()) / WEEK_MS);
    if (idx < 0 || idx >= weeksBack) return;
    const bucket = buckets[weeksBack - 1 - idx];
    if (!bucket) return;
    bucket.contributions += 1;
    if (c.status === "approved") bucket.xp += c.points_earned ?? 0;
  });

  return buckets;
}
