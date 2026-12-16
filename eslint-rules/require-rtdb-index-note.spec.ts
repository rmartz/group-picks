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
