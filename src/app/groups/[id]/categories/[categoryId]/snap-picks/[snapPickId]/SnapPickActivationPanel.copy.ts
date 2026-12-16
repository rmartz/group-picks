export const SNAP_PICK_ACTIVATION_COPY = {
  closesAtPrefix: "Closes",
  customLabel: "Custom length (minutes)",
  durationLabel: "How long is voting open?",
  durationOptions: {
    "1-hour": "1 hour",
    "2-hours": "2 hours",
    "4-hours": "4 hours",
    custom: "Custom…",
    "same-day": "Until midnight today",
  },
  errorDefault: "Something went wrong. Please try again.",
  inProgressHeading: "Voting is open",
  noVotesMessage: "No votes cast — no winner this round.",
  startButton: "Start a pick",
  winnerHeading: "Winner",
} as const;
