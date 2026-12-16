const providerLabels: Record<string, string> = {
  "apple.com": "Apple",
  "google.com": "Google",
  password: "Email & password",
};

export const USER_PROFILE_COPY = {
  displayNameLabel: "Display name",
  displayNamePlaceholder: "Enter your display name",
  errors: {
    default: "Failed to update profile. Please try again.",
  },
  linkedAccountsTitle: "Linked accounts",
  providers: providerLabels,
  saveButton: "Save",
  successMessage: "Profile updated.",
  title: "Profile",
} as const;
