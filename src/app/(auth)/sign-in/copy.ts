export const SIGN_IN_COPY = {
  appleButton: "Continue with Apple",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  errors: {
    "auth/account-exists-with-different-credential":
      "You already have an account using a different sign-in method.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/network-request-failed":
      "Network error. Check your connection and try again.",
    "auth/popup-blocked":
      "Your browser blocked the sign-in popup. Allow popups and try again.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/user-not-found": "Invalid email or password.",
    "auth/wrong-password": "Invalid email or password.",
    default: "Something went wrong. Please try again.",
  },
  forgotPasswordLink: "Forgot password?",
  googleButton: "Continue with Google",
  orDivider: "or",
  passwordLabel: "Password",
  signUpLink: "Sign up",
  signUpPrompt: "Don't have an account?",
  submitButton: "Sign in",
  title: "Sign in",
} as const;
