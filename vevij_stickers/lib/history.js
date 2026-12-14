// lib/history.js — generation history, flat top-level collection (DEC-019).
// Path: history/{historyId} = {userId, userName, userEmail, createdAt, template..., rows, counts}
// Employees query their own docs (where userId == uid); admins may read all.
// Sticker PNGs are NOT stored; history re-renders from rows + template snapshot.
import { collection, addDoc, deleteDoc, doc, onSnapshot, query, where, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { sanitizeTemplate } from "./templates";

function historyCollection() {
  return db ? collection(db, "history") : null;
}

function byNewest(list) {
  const ms = (v) => (v?.toMillis ? v.toMillis() : v ? new Date(v).getTime() : 0);
  return list.sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
}

// Save one generation batch for this user. Returns history id, or null when Firestore is unavailable.
export async function saveGenerationRecord(user, { rows, template, stickers, failures }) {
  const col = historyCollection();
  if (!col) return null;
  const intended = rows.reduce((s, r) => s + (parseInt(r.qty, 10) || 0), 0);
  const ref = await addDoc(col, {
    userId: user.uid,
    userName: user.displayName || null,
    userEmail: user.email || null,
    createdAt: serverTimestamp(),
    templateId: template.id || null,
    templateName: template.name || "Template",
    templateSnapshot: sanitizeTemplate(template),
    rows,
    rowCount: rows.length,
    stickerCount: stickers?.length ?? 0,
    intendedStickers: intended,
    failures: failures || 0,
  });
  return ref.id;
}

// Realtime list for one user id (employee's own history, or an admin viewing a user).
// Filter only on userId (single-field index); newest-first sorting is done client-side.
export function subscribeUserHistory(userId, onList, onError) {
  const col = historyCollection();
  if (!col || !userId) { onList([]); return () => {}; }
  const q = query(col, where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    onList(byNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, (e) => { console.error("History subscription error:", e); if (onError) onError(e); });
}

// Back-compat convenience: this signed-in user's own history.
export function subscribeHistory(user, onList, onError) {
  return subscribeUserHistory(user?.uid, onList, onError);
}

// Admin: realtime list of ALL history (rules allow admin read).
export function subscribeAllHistory(onList, onError) {
  const col = historyCollection();
  if (!col) { onList([]); return () => {}; }
  return onSnapshot(col, (snap) => {
    onList(byNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, (e) => { console.error("All history subscription error:", e); if (onError) onError(e); });
}

export async function deleteHistoryRecord(user, id) {
  if (!db || !user?.uid || !id) return;
  await deleteDoc(doc(db, "history", id));
}
