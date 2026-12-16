import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

/**
 * A Realtime Database `orderByChild` query without an `.indexOn` index makes
 * the server download and filter the whole node on every read. This repo has
 * no committed database rules file, so each index is recorded as a comment
 * beside the query that needs it and added to the rules by hand. The rule
 * requires that comment: one naming `.indexOn` and the child key, above the
 * call in the same top-level function or statement.
 */
export const requireRtdbIndexNote = createRule({
  name: "require-rtdb-index-note",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require an `.indexOn` note beside every Realtime Database `orderByChild` query.",
    },
    messages: {
      missing:
        'Note the index this query needs above it, as `// "<path>": { ".indexOn": ["{{key}}"] }`, and add it to the database rules.',
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;
    return {
      CallExpression(node) {
        const { callee } = node;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.computed ||
          callee.property.type !== AST_NODE_TYPES.Identifier ||
          callee.property.name !== "orderByChild"
        )
          return;
        const [arg] = node.arguments;
        const key =
          arg?.type === AST_NODE_TYPES.Literal && typeof arg.value === "string"
            ? arg.value
            : undefined;
        // The top-level statement (a direct child of `Program`) holding the call.
        const statement = sourceCode.getAncestors(node)[1] ?? node;
        const noted = sourceCode
          .getCommentsBefore(statement)
          .concat(sourceCode.getCommentsInside(statement))
          .some(
            (comment) =>
              comment.range[1] <= node.range[0] &&
              comment.value.includes(".indexOn") &&
              (key === undefined || comment.value.includes(`"${key}"`)),
          );
        if (!noted)
          context.report({
            node,
            messageId: "missing",
            data: { key: key ?? "<child key>" },
          });
      },
    };
  },
});
