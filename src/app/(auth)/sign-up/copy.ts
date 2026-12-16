export const SIGN_UP_COPY = {
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  errors: {
    "auth/email-already-in-use":
      "An account with this email already exists. Sign in instead.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/network-request-failed":
      "Network error. Check your connection and try again.",
    "auth/operation-not-allowed": "Email sign-up is currently unavailable.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/weak-password": "Password must be at least 6 characters.",
    default: "Something went wrong. Please try again.",
  },
  passwordLabel: "Password",
  signInLink: "Sign in",
  signInPrompt: "Already have an account?",
  submitButton: "Create account",
  title: "Create an account",
} as const;
