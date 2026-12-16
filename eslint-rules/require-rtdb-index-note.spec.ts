import { requireRtdbIndexNote } from "./require-rtdb-index-note.ts";
import { ruleTester } from "./rule-tester.ts";

const db = "declare const db: { ref(path: string): any };";

ruleTester.run("require-rtdb-index-note", requireRtdbIndexNote, {
  valid: [
    // Noted above the function that holds the query.
    `${db}
// Add to database rules:
//   "categories": { ".indexOn": ["public/groupId"] }
async function f(id: string) {
  return db.ref("categories").orderByChild("public/groupId").equalTo(id).get();
}`,
    // Noted inside the function, above the query.
    `${db}
async function f(id: string) {
  //   "invites": { ".indexOn": ["groupId"] }
  return db.ref("invites").orderByChild("groupId").equalTo(id).get();
}`,
    // One note may list several keys.
    `${db}
//   "picks": { ".indexOn": ["closedAt", "dueDate"] }
const q = db.ref("picks").orderByChild("dueDate");`,
    // A note in the declared function covers a query in its callback.
    `${db}
// "picks": { ".indexOn": ["closedAt"] }
export const f = (ids: string[]) =>
  Promise.all(ids.map(async () => db.ref("picks").orderByChild("closedAt").get()));`,
    // Noted above a class method.
    `${db}
class Store {
  // "picks": { ".indexOn": ["closedAt"] }
  open() { return db.ref("picks").orderByChild("closedAt"); }
}`,
    // The modular client SDK's bare `orderByChild(…)`.
    `import { orderByChild } from "firebase/database";
// "picks": { ".indexOn": ["closedAt"] }
const c = orderByChild("closedAt");`,
    // A local helper of the same name is not a database query.
    "function orderByChild<T>(items: T[], key: keyof T) { return items; } orderByChild([{ n: 1 }], 'n');",
    // A note at the top of a hook covers its `queryFn` callback.
    `${db}
declare function useQuery(o: { queryFn: () => unknown }): unknown;
export function usePicks() {
  // "picks": { ".indexOn": ["closedAt"] }
  return useQuery({ queryFn: () => db.ref("picks").orderByChild("closedAt").get() });
}`,
    // A note in the outer function covers a nested const arrow.
    `${db}
async function outer() {
  // "picks": { ".indexOn": ["dueDate"] }
  const y = 2;
  const inner = () => db.ref("picks").orderByChild("dueDate");
  return [y, inner];
}`,
    // A note above an object of query functions.
    `${db}
// "votes": { ".indexOn": ["votedBy"] }
export const api = { list: () => db.ref("votes").orderByChild("votedBy").get() };`,
    // A note in the middle of a chain, just above the call.
    `${db}
const q = db
  .ref("picks")
  // "picks": { ".indexOn": ["closedAt"] }
  .orderByChild("closedAt");`,
    // A note above a wrapped function.
    `${db}
declare function cache<T>(fn: T): T;
// "picks": { ".indexOn": ["closedAt"] }
export const f = cache(async () => db.ref("picks").orderByChild("closedAt").get());`,
    // A note that wraps across lines.
    `${db}
// "picks": { ".indexOn": [
//   "closedAt" ] }
const q = db.ref("picks").orderByChild("closedAt");`,
    // An aliased modular import.
    `import { orderByChild as byChild } from "firebase/database";
// "picks": { ".indexOn": ["closedAt"] }
const c = byChild("closedAt");`,
    // Other ordering calls and property names are not queries by child.
    `${db} const q = db.ref("picks").orderByKey();`,
    "const mock = { orderByChild: () => undefined };",
  ],
  invalid: [
    {
      // No note at all.
      code: `${db}
async function f(id: string) {
  return db.ref("categories").orderByChild("public/groupId").equalTo(id).get();
}`,
      errors: [{ messageId: "missing", data: { key: "public/groupId" } }],
    },
    {
      // The note covers a different key from the one queried.
      code: `${db}
// "invites": { ".indexOn": ["groupId"] }
async function f(id: string) {
  return Promise.all([
    db.ref("invites").orderByChild("groupId").equalTo(id).get(),
    db.ref("categories").orderByChild("public/groupId").equalTo(id).get(),
  ]);
}`,
      errors: [{ messageId: "missing", data: { key: "public/groupId" } }],
    },
    {
      // A note in another function does not count.
      code: `${db}
// "picks": { ".indexOn": ["closedAt"] }
function a() { return db.ref("picks").orderByChild("closedAt"); }
function b() { return db.ref("picks").orderByChild("closedAt"); }`,
      errors: [{ messageId: "missing", line: 4 }],
    },
    {
      // A note on one method does not cover another method of the class.
      code: `${db}
// "a": { ".indexOn": ["groupId"] }
class Store {
  a() { return db.ref("a").orderByChild("groupId"); }
  b() { return db.ref("b").orderByChild("groupId"); }
}`,
      errors: [
        { messageId: "missing", line: 4 },
        { messageId: "missing", line: 5 },
      ],
    },
    {
      // A note on one class field does not cover another.
      code: `${db}
class Store {
  // "a": { ".indexOn": ["k"] }
  a = 1;
  b = db.ref("b").orderByChild("k");
}`,
      errors: [{ messageId: "missing", line: 5 }],
    },
    {
      // An aliased modular import is checked too.
      code: `import { orderByChild as byChild } from "firebase/database";
const c = byChild("closedAt");`,
      errors: [{ messageId: "missing" }],
    },
    {
      // The modular client SDK's bare call is checked too.
      code: `import { orderByChild } from "firebase/database";
const c = orderByChild("closedAt");`,
      errors: [{ messageId: "missing" }],
    },
    {
      // A note below the query does not count.
      code: `${db}
function f() {
  const q = db.ref("picks").orderByChild("closedAt");
  // "picks": { ".indexOn": ["closedAt"] }
  return q;
}`,
      errors: [{ messageId: "missing" }],
    },
    {
      // A comment that names the key without the index does not count.
      code: `${db}
// Ordered by "closedAt".
const q = db.ref("picks").orderByChild("closedAt");`,
      errors: [{ messageId: "missing" }],
    },
  ],
});
