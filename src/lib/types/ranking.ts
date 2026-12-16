export interface PriorPickBannerData {
  overlappingCount: number;
  pickTitle: string;
  prefillAssignments: Record<string, RankingTier>;
  rankedAt: Date;
}

export const RankingTier = {
  LoveIt: "love_it",
  Maybe: "maybe",
  NotForMe: "not_for_me",
  Unranked: "unranked",
  Yes: "yes",
} as const;

export type RankingTier = (typeof RankingTier)[keyof typeof RankingTier];

/** The tiers in display order, best first. */
export const TIER_ORDER = [
  RankingTier.LoveIt,
  RankingTier.Yes,
  RankingTier.Maybe,
  RankingTier.NotForMe,
  RankingTier.Unranked,
] as const;
