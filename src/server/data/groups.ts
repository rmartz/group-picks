import { getDatabase } from "firebase-admin/database";

import { getAdminApp, getAdminAuth } from "@/lib/firebase/admin";
import { firebaseToGroup } from "@/lib/firebase/schema/group";
import type { Group } from "@/lib/types/group";

export async function getGroupById(id: string): Promise<Group | undefined> {
  const db = getDatabase(getAdminApp());

  const [publicSnap, membersSnap] = await Promise.all([
    db.ref(`groups/${id}/public`).get(),
    db.ref(`groups/${id}/members`).get(),
  ]);

  if (!publicSnap.exists()) return undefined;

  const publicData: unknown = publicSnap.val();
  const memberIds = membersSnap.exists()
    ? Object.keys(membersSnap.val() as Record<string, unknown>)
    : [];

  return firebaseToGroup(id, publicData, memberIds);
}

export async function getGroupsByUserId(uid: string): Promise<Group[]> {
  const db = getDatabase(getAdminApp());

  const membershipSnap = await db.ref(`users/${uid}/groups`).get();
  if (!membershipSnap.exists()) return [];

  const groupIds = Object.keys(membershipSnap.val() as Record<string, unknown>);

  const groups = await Promise.all(groupIds.map((id) => getGroupById(id)));
  return groups.filter((g): g is Group => g !== undefined);
}

export async function getMemberDisplayNames(
  uids: string[],
  limit?: number,
): Promise<{ uid: string; name: string }[]> {
  // Opt-in cap: when a limit is provided, only the first N members are
  // resolved. Callers that need the full roster omit it and are unaffected.
  const targetUids = limit === undefined ? uids : uids.slice(0, limit);
  if (targetUids.length === 0) return [];
  const { users } = await getAdminAuth().getUsers(
    targetUids.map((uid) => ({ uid })),
  );
  const nameByUid = new Map(
    users.map((u) => [u.uid, u.displayName ?? u.email ?? u.uid]),
  );
  return targetUids.map((uid) => ({ uid, name: nameByUid.get(uid) ?? uid }));
}

export async function updatePicksRestricted(
  groupId: string,
  picksRestricted: boolean,
): Promise<void> {
  const db = getDatabase(getAdminApp());
  await db.ref(`groups/${groupId}/public/picksRestricted`).set(picksRestricted);
}

export async function removeMember(
  groupId: string,
  uid: string,
): Promise<{ lastMember: boolean }> {
  const db = getDatabase(getAdminApp());
  // Atomically check-and-remove the calling member: if they are the last
  // member, abort the transaction (returning undefined leaves the data
  // untouched and result.committed === false). Otherwise, write back the
  // members object with the calling uid removed in a single atomic step.
  // Concurrency-safety matters here: without the transaction, two concurrent
  // calls in a two-member group can both pass the last-member guard and
  // both delete their own uid, leaving the group with an empty members map.
  const result = await db
    .ref(`groups/${groupId}/members`)
    .transaction((members: Record<string, unknown> | null) => {
      if (!members) return undefined;
      if (!(uid in members)) return members;
      if (Object.keys(members).length <= 1) return undefined;
      return Object.fromEntries(
        Object.entries(members).filter(([key]) => key !== uid),
      );
    });
  if (!result.committed) return { lastMember: true };
  // Best-effort follow-up: clean up the user-index entry. The transaction
  // already removed the user from the group (which is the user-facing
  // change), so a failure here would leave a dangling user-index entry but
  // would not affect group membership.
  await db.ref("/").update({
    [`users/${uid}/groups/${groupId}`]: null,
  });
  return { lastMember: false };
}

export async function removeGroupMember(
  groupId: string,
  uid: string,
): Promise<void> {
  const db = getDatabase(getAdminApp());
  await db.ref("/").update({
    [`groups/${groupId}/members/${uid}`]: null,
    [`groups/${groupId}/public/adminIds/${uid}`]: null,
    [`users/${uid}/groups/${groupId}`]: null,
  });
}

export async function promoteAdmin(
  groupId: string,
  uid: string,
): Promise<void> {
  const db = getDatabase(getAdminApp());
  await db.ref(`groups/${groupId}/public/adminIds/${uid}`).set(true);
}

export async function revokeAdmin(groupId: string, uid: string): Promise<void> {
  const db = getDatabase(getAdminApp());
  await db.ref(`groups/${groupId}/public/adminIds/${uid}`).remove();
}

export async function deleteGroup(
  groupId: string,
  memberIds: string[],
): Promise<void> {
  const db = getDatabase(getAdminApp());
  // Every invite node — active or inactive — carries the group's id for its
  // whole lifetime (createGroupInvite only flips `active` on regeneration), so
  // querying by groupId captures the current token plus every historical
  // regeneration, leaving no orphaned invites/ nodes behind.
  // Requires Firebase Realtime Database indexes on "public/groupId" at the
  // "categories" path and on "groupId" at the "invites" path. Add to database
  // rules:
  //   "categories": { ".indexOn": ["public/groupId"] }
  //   "invites": { ".indexOn": ["groupId"] }
  const [categorySnap, inviteSnap] = await Promise.all([
    db.ref("categories").orderByChild("public/groupId").equalTo(groupId).get(),
    db.ref("invites").orderByChild("groupId").equalTo(groupId).get(),
  ]);

  const updates: Record<string, null> = {
    [`groups/${groupId}`]: null,
  };
  for (const uid of memberIds) {
    updates[`users/${uid}/groups/${groupId}`] = null;
  }
  inviteSnap.forEach((invite) => {
    const inviteKey = invite.key;
    if (!inviteKey) return;
    updates[`invites/${inviteKey}`] = null;
  });
  categorySnap.forEach((category) => {
    const categoryKey = category.key;
    if (!categoryKey) return;
    const pickIds = Object.keys(
      (category.child("picks").val() as Record<string, unknown> | null) ?? {},
    );
    for (const pickId of pickIds) {
      updates[`picks/${pickId}`] = null;
      updates[`rankings/${pickId}`] = null;
    }
    updates[`categories/${categoryKey}`] = null;
  });
  await db.ref("/").update(updates);
}
