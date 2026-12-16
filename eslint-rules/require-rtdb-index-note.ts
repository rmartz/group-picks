import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES, TSESLint } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

// What a note is scoped to: a function, or a class or object member.
const SCOPES = new Set<string>([
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.Property,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.StaticBlock,
]);

// Nodes that wrap a scope without adding a statement of their own, so a
// comment directly above them documents it: `export`, `const f = …`,
// `cache(async () => …)`, an object or array of functions, a class method.
const WRAPPERS = new Set<string>([
  AST_NODE_TYPES.ArrayExpression,
  AST_NODE_TYPES.CallExpression,
  AST_NODE_TYPES.ExportDefaultDeclaration,
  AST_NODE_TYPES.ExportNamedDeclaration,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.ObjectExpression,
  AST_NODE_TYPES.Property,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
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
 * the call, either inside the outermost function (or class/object member)
 * that holds the call or directly above it. It checks that the note exists
 * and names the key, not that the index or its path is right.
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
        // The outermost function or class/object member holding the query;
        // outside any, the top-level statement.
        const scope =
          ancestors.find((ancestor) => SCOPES.has(ancestor.type)) ??
          ancestors[1] ??
          node;
        // A note inside that scope, or directly above it or anything wrapping it.
        const comments = [...sourceCode.getCommentsInside(scope)];
        let owner: TSESTree.Node = scope;
        for (;;) {
          comments.push(...sourceCode.getCommentsBefore(owner));
          if (!WRAPPERS.has(owner.parent?.type ?? "")) break;
          owner = owner.parent ?? owner;
        }
        // In a chain, the note may sit just above `.orderByChild(…)`.
        const queryStart =
          node.callee.type === AST_NODE_TYPES.MemberExpression
            ? node.callee.property.range[0]
            : node.range[0];
        // Join consecutive `//` lines, so a note may wrap.
        const notes: string[] = [];
        let previousLine = -1;
        for (const comment of comments
          .filter((c) => c.range[1] <= queryStart)
          .sort((a, b) => a.range[0] - b.range[0])) {
          const continued =
            comment.loc.start.line === previousLine + 1
              ? notes.pop()
              : undefined;
          notes.push((continued ?? "") + comment.value);
          previousLine = comment.loc.end.line;
        }
        const noted = notes.some(
          (note) =>
            note.includes(".indexOn") &&
            (key === undefined || note.includes(`"${key}"`)),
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
