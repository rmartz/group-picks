import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

// Nodes that wrap a function without adding a statement of their own, so a
// comment above them documents the function: `export`, `const f = …`, a method.
const FUNCTION_WRAPPERS = new Set<string>([
  AST_NODE_TYPES.ExportDefaultDeclaration,
  AST_NODE_TYPES.ExportNamedDeclaration,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.Property,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.VariableDeclaration,
  AST_NODE_TYPES.VariableDeclarator,
]);

function isOrderByChild(callee: TSESTree.Expression): boolean {
  if (callee.type === AST_NODE_TYPES.Identifier)
    return callee.name === "orderByChild";
  return (
    callee.type === AST_NODE_TYPES.MemberExpression &&
    !callee.computed &&
    callee.property.type === AST_NODE_TYPES.Identifier &&
    callee.property.name === "orderByChild"
  );
}

/**
 * A Realtime Database `orderByChild` query without an `.indexOn` index makes
 * the server download and filter the whole node on every read. This repo has
 * no committed database rules file (#433), so each index is recorded as a
 * comment beside the query that needs it and added to the rules by hand. The
 * rule requires that comment: one naming `.indexOn` and the queried key, above
 * the call, inside the function that makes the query or directly above that
 * function. It checks that the note exists, not that the index does.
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
        if (!isOrderByChild(node.callee)) return;
        const [arg] = node.arguments;
        const key =
          arg?.type === AST_NODE_TYPES.Literal && typeof arg.value === "string"
            ? arg.value
            : undefined;
        const ancestors = sourceCode.getAncestors(node);
        // The innermost declared function (a declaration, method or
        // `const f = …`), skipping inline callbacks such as `.map(async …)`.
        const fn = ancestors.findLast(
          (ancestor) =>
            ancestor.type === AST_NODE_TYPES.FunctionDeclaration ||
            ((ancestor.type === AST_NODE_TYPES.ArrowFunctionExpression ||
              ancestor.type === AST_NODE_TYPES.FunctionExpression) &&
              FUNCTION_WRAPPERS.has(ancestor.parent.type)),
        );
        // Outside any function, the scope is the top-level statement.
        let owner = fn ?? ancestors[1] ?? node;
        while (FUNCTION_WRAPPERS.has(owner.parent?.type ?? ""))
          owner = owner.parent ?? owner;
        const noted = sourceCode
          .getCommentsBefore(owner)
          .concat(sourceCode.getCommentsInside(fn ?? owner))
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
