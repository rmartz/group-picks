import { copyFileExports } from "./copy-file-exports.ts";
import { ruleTester } from "./rule-tester.ts";

ruleTester.run("copy-file-exports", copyFileExports, {
  valid: [
    "export const GROUP_CARD_COPY = { title: 'Row' } as const;",
    "export const A_COPY = { a: 'a' } as const; export const B_COPY = { b: 'b' } as const;",
    "const shared = 'x'; export const A_COPY = { a: shared } as const;",
    "type Kind = 'a' | 'b'; export const KIND_COPY = { a: 'A', b: 'B' } as const satisfies Record<Kind, string>;",
    "export const GROUP_CARD_COPY = { title: 'Row' } as const; export type GroupCardCopy = typeof GROUP_CARD_COPY;",
  ],
  invalid: [
    {
      code: "export const GroupCardCopy = { title: 'Row' } as const;",
      errors: [{ messageId: "shape" }],
    },
    {
      code: "export const GROUP_CARD_COPY = { title: 'Row' };",
      errors: [{ messageId: "shape" }],
    },
    {
      code: "export function label() { return 'Row'; }",
      errors: [{ messageId: "shape" }],
    },
    {
      code: "const GROUP_CARD_COPY = { title: 'Row' } as const; export default GROUP_CARD_COPY;",
      errors: [{ messageId: "shape" }],
    },
  ],
});
