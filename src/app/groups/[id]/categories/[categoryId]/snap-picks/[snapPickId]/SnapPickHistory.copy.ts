export const SNAP_PICK_HISTORY_COPY = {
  emptyState: "No picks yet — start one!",
  noWinnerTitle: "No winner",
  participantCount: (count: number) =>
    `${count.toString()} ${count === 1 ? "voter" : "voters"}`,
  topPicksLabel: "Top picks:",
  winCount: (title: string, wins: number) => `${title} ×${wins.toString()}`,
} as const;
