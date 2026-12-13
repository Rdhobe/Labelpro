// lib/history.js — per-user generation history in Firestore.
// Path: users/{userId}/sticker_history/{historyId} — only the owner can read/write (firestore.rules).
// Stored: normalized rows + full template snapshot + counts. Sticker PNGs are NOT stored;
// history re-renders them from rows+snapshot (printable again, immutable to later template edits).
import { collection, addDoc, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { sanitizeTemplate } from "./templates";

export function historyCollection(user) {
  if (!db || !user?.uid) return null;
  return collection(db, "users", user.uid, "sticker_history");
}

// Save one generation batch for this user. Returns history id, or null when Firestore is unavailable.
export async function saveGenerationRecord(user, { rows, template, stickers, failures }) {
  const col = historyCollection(user);
  if (!col) return null;
  const intended = rows.reduce((s, r) => s + (parseInt(r.qty, 10) || 0), 0);
  const ref = await addDoc(col, {
    userId: user.uid,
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

// Realtime list of THIS user's history only (query is scoped to users/{uid}/...), newest first.
export function subscribeHistory(user, onList, onError) {
  const col = historyCollection(user);
  if (!col) { onList([]); return () => {}; }
  const q = query(col, orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    onList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, (e) => { console.error("History subscription error:", e); if (onError) onError(e); });
}

export async function deleteHistoryRecord(user, id) {
  if (!db || !user?.uid || !id) return;
  await deleteDoc(doc(db, "users", user.uid, "sticker_history", id));
}
