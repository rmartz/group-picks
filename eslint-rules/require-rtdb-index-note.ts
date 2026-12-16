import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES, TSESLint } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

// Nodes that wrap a function without adding a statement of their own, so a
// comment directly above them documents the function: `export`, `const f = …`,
// an object of functions, a class method.
const FUNCTION_WRAPPERS = new Set<string>([
  AST_NODE_TYPES.ExportDefaultDeclaration,
  AST_NODE_TYPES.ExportNamedDeclaration,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.ObjectExpression,
  AST_NODE_TYPES.Property,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.VariableDeclaration,
  AST_NODE_TYPES.VariableDeclarator,
]);

/** `ref.orderByChild(…)`, or the modular SDK's `orderByChild` from `firebase/database`. */
function isOrderByChild(
  callee: TSESTree.Expression,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  if (callee.type === AST_NODE_TYPES.MemberExpression)
    return (
      !callee.computed &&
      callee.property.type === AST_NODE_TYPES.Identifier &&
      callee.property.name === "orderByChild"
    );
  if (callee.type !== AST_NODE_TYPES.Identifier) return false;
  const variable = sourceCode
    .getScope(callee)
    .references.find((ref) => ref.identifier === callee)?.resolved;
  const [def] = variable?.defs ?? [];
  return (
    def?.type === TSESLint.Scope.DefinitionType.ImportBinding &&
    def.parent.type === AST_NODE_TYPES.ImportDeclaration &&
    def.parent.source.value === "firebase/database" &&
    def.node.type === AST_NODE_TYPES.ImportSpecifier &&
    def.node.imported.type === AST_NODE_TYPES.Identifier &&
    def.node.imported.name === "orderByChild"
  );
}

/**
 * A Realtime Database `orderByChild` query without an `.indexOn` index makes
 * the server download and filter the whole node on every read. This repo has
 * no committed database rules file (#433), so each index is recorded as a
 * comment beside the query that needs it and added to the rules by hand. The
 * rule requires that comment: one naming `.indexOn` and the queried key, above
 * the call, either inside the outermost function that holds the call or
 * directly above that function. It checks that the note exists, not that the
 * index does.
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
        if (!isOrderByChild(node.callee, sourceCode)) return;
        const [arg] = node.arguments;
        const key =
          arg?.type === AST_NODE_TYPES.Literal && typeof arg.value === "string"
            ? arg.value
            : undefined;
        const ancestors = sourceCode.getAncestors(node);
        const fn = ancestors.find(
          (ancestor) =>
            ancestor.type === AST_NODE_TYPES.ArrowFunctionExpression ||
            ancestor.type === AST_NODE_TYPES.FunctionDeclaration ||
            ancestor.type === AST_NODE_TYPES.FunctionExpression,
        );
        // Outside any function, the scope is the top-level statement.
        const scope = fn ?? ancestors[1] ?? node;
        // A note directly above the function, or above anything wrapping it.
        const comments = [...sourceCode.getCommentsInside(scope)];
        let owner: TSESTree.Node = scope;
        for (;;) {
          comments.push(...sourceCode.getCommentsBefore(owner));
          if (!FUNCTION_WRAPPERS.has(owner.parent?.type ?? "")) break;
          owner = owner.parent ?? owner;
        }
        const noted = comments.some(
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
