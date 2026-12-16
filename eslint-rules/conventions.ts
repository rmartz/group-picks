import type { TSESLint } from "@typescript-eslint/utils";

import { localPlugin } from "./index.ts";

const LINTED_TS = ["eslint-rules/**/*.ts", "src/**/*.{ts,tsx}", "*.{ts,tsx}"];

// `no-restricted-syntax` selectors for the written conventions. ESLint does not
// merge this rule's array across config objects (the last match wins), so the
// story and `.test` blocks below repeat these alongside their own additions.
const NO_RESTRICTED_SYNTAX = [
  {
    selector: "TSImportType",
    message:
      'No inline import("…").Type — use a module-level `import type { … } from "…"`.',
  },
  {
    selector: "CallExpression > FunctionExpression.callee",
    message:
      "No IIFEs — extract a named helper or compute the value with a plain expression.",
  },
  {
    selector: "CallExpression > ArrowFunctionExpression.callee",
    message:
      "No IIFEs — extract a named helper or compute the value with a plain expression.",
  },
  {
    selector: "CallExpression[callee.property.name='then']",
    message: "Use async/await, not a .then() chain.",
  },
  {
    selector: "CallExpression[callee.name='test'][callee.type='Identifier']",
    message: "Use it() from Vitest, not test().",
  },
  {
    selector: "MemberExpression[property.name='toBeInTheDocument']",
    message:
      "Don't use .toBeInTheDocument() — use .toBeDefined() or check .textContent.",
  },
];

/**
 * The config blocks that enforce this repo's code conventions (AGENTS.md):
 * core-rule restrictions first, then this repo's own `local/*` rules. Each
 * one turns a piece of recurring review feedback into a lint error; see
 * "Preventing Recurrence" in AGENTS.md before adding prose for a pattern a
 * rule could catch instead.
 */
export const conventionConfigs: TSESLint.FlatConfig.ConfigArray = [
  {
    files: LINTED_TS,
    rules: {
      // "Use module-level `import type`." Auto-fixes value imports of
      // type-only bindings into a separate `import type` statement.
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/no-import-type-side-effects": "error",
      "no-duplicate-imports": ["error", { allowSeparateTypeImports: true }],
      "no-restricted-syntax": ["error", ...NO_RESTRICTED_SYNTAX],
    },
  },
  {
    // "Use named exports, not default exports." The exceptions follow.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-exports": [
        "error",
        {
          restrictDefaultExports: {
            defaultFrom: true,
            direct: true,
            named: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
    },
  },
  {
    // Next.js requires a default export from its special route and metadata
    // files, Redux slices keep their reducer as the default export, and a
    // story file's default export is its required `meta`.
    files: [
      "src/app/**/{default,error,forbidden,global-error,global-not-found,layout,loading,not-found,page,template,unauthorized}.tsx",
      "src/app/**/{apple-icon,icon,opengraph-image,sitemap,twitter-image}.{ts,tsx}",
      "src/app/{manifest,robots}.ts",
      "src/**/*-slice.ts",
      "src/**/*.stories.{ts,tsx}",
    ],
    rules: {
      "no-restricted-exports": "off",
    },
  },
  {
    // "Stories use mock data fixtures — never import from Firebase or depend
    // on runtime providers." Type imports stay allowed.
    files: ["src/**/*.stories.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...NO_RESTRICTED_SYNTAX,
        {
          selector: "ExportDefaultDeclaration > :not(Identifier[name='meta'])",
          message:
            "A story file's only default export is `export default meta`.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex:
                "^(firebase|firebase-admin|@tanstack/react-query|react-redux|next/navigation)(/.*)?$|^@/(services|hooks|store|lib/firebase)(/.*)?$",
              allowTypeImports: true,
              message:
                "Stories use mock fixtures only: no Firebase, data services, hooks, stores, query client or router.",
            },
          ],
        },
      ],
    },
  },
  {
    files: LINTED_TS,
    plugins: { local: localPlugin },
    rules: {
      "local/alphabetical-members": "error",
      "local/component-props-interface": "error",
      "local/no-immediate-return": "error",
    },
  },
  {
    files: ["src/**/copy.ts", "src/**/*.copy.ts"],
    plugins: { local: localPlugin },
    rules: {
      "local/copy-file-exports": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.spec.{ts,tsx}"],
    plugins: { local: localPlugin },
    rules: {
      "local/require-rtdb-index-note": "error",
    },
  },
  {
    files: ["src/**/*.spec.{ts,tsx}"],
    plugins: { local: localPlugin },
    rules: {
      "local/require-rtl-cleanup": "error",
    },
  },
  {
    // "Use `.spec.ts` / `.spec.tsx`, not `.test.ts`": every Vitest project
    // includes only `*.spec.*`, so a `.test` file would silently never run.
    files: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...NO_RESTRICTED_SYNTAX,
        {
          selector: "Program",
          message:
            "Name test files `*.spec.ts(x)`, not `*.test.ts(x)`: Vitest only runs `*.spec.*`.",
        },
      ],
    },
  },
];
