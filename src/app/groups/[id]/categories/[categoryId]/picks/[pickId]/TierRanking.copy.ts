import { RankingTier } from "@/lib/types/ranking";

export const TIER_RANKING_COPY = {
  fromPriorPickLabel: "↩ from prior pick",
  tiers: {
    [RankingTier.LoveIt]: "Love it",
    [RankingTier.Maybe]: "Maybe",
    [RankingTier.NotForMe]: "Not for me",
    [RankingTier.Unranked]: "Unranked",
    [RankingTier.Yes]: "Yes",
  },
} as const;
