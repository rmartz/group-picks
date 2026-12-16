import { componentPropsInterface } from "./component-props-interface.ts";
import { ruleTester } from "./rule-tester.ts";

const filename = "react.tsx";

ruleTester.run("component-props-interface", componentPropsInterface, {
  valid: [
    {
      // A named interface with an inline type argument is still named.
      code: "interface TableProps<T> { rows: T[] } function Table({ rows }: TableProps<{ id: string }>) { return <p>{rows.length}</p>; }",
      filename,
    },
    {
      code: "interface RowProps { a: number } function Row({ a }: RowProps) { return <p>{a}</p>; }",
      filename,
    },
    { code: "function Row() { return <p />; }", filename },
    {
      code: "function renderRow({ a }: { a: number }) { return <p>{a}</p>; }",
      filename,
    },
    { code: "function Total({ a }: { a: number }) { return a; }", filename },
    {
      code: "interface ReactProps { a: number } export default function ({ a }: ReactProps) { return <p>{a}</p>; }",
      filename,
    },
  ],
  invalid: [
    {
      // An anonymous default export is named after its file (`react.tsx`).
      code: "export default function ({ a }: { a: number }) { return <p>{a}</p>; }",
      filename,
      errors: [{ messageId: "inline", data: { name: "React" } }],
    },
    {
      code: "function Row({ a }: { a: number }) { return <p>{a}</p>; }",
      filename,
      errors: [{ messageId: "inline", data: { name: "Row" } }],
    },
    {
      code: "interface RowProps { a: number } const Row = ({ a, b }: RowProps & { b: string }) => <p>{a}{b}</p>;",
      filename,
      errors: [{ messageId: "inline", data: { name: "Row" } }],
    },
    {
      code: "interface Props { a: number } function Row({ a }: Props) { return <p>{a}</p>; }",
      filename,
      errors: [{ messageId: "bareProps", data: { name: "Row" } }],
    },
    {
      code: "interface Props { a: number } function Row({ a }: Readonly<Props>) { return <p>{a}</p>; }",
      filename,
      errors: [{ messageId: "bareProps", data: { name: "Row" } }],
    },
    {
      code: "import type React from 'react'; interface Props { a: number } function Row({ a }: Readonly<React.PropsWithChildren<Props>>) { return <p>{a}</p>; }",
      filename,
      errors: [{ messageId: "bareProps", data: { name: "Row" } }],
    },
    {
      code: "function Card({ title }: Readonly<{ title: string }>) { return <p>{title}</p>; }",
      filename,
      errors: [{ messageId: "inline", data: { name: "Card" } }],
    },
  ],
});
