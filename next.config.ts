import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
};

export default withSentryConfig(nextConfig, {
  org: process.env["SENTRY_ORG"],
  project: process.env["SENTRY_PROJECT"],

  // Source map upload auth token — store in .env.sentry-build-plugin, not .env
  authToken: process.env["SENTRY_AUTH_TOKEN"],

  // Upload wider set of client source files for better stack trace resolution
  widenClientFileUpload: true,

  // Delete client source maps from the build output (uploaded or not) to prevent end-user exposure
  sourcemaps: {
    delete: true,
  },

  // Strip debug logging statements from the production bundle
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
  },

  // Suppress non-CI output
  silent: !process.env["CI"],
});
