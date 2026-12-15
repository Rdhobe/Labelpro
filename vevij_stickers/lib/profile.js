// lib/profile.js — simple per-user profile + role/access (DEC-018, DEC-019).
// One doc per user: users/{uid} = {uid, name, company, email, role, active, createdAt}
// role: "employee" (default) | "admin"; active: true|false (admin-managed access).
// Rules: owner reads own doc; admins read/update all; signup/ensure create employee+active.
import { doc, getDoc, setDoc, updateDoc, collection, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export const ROLE_EMPLOYEE = "employee";
export const ROLE_ADMIN = "admin";

export function profileRef(uid) {
  return db && uid ? doc(db, "users", uid) : null;
}

export function isAdminProfile(profile) {
  return profile?.role === ROLE_ADMIN;
}

function defaultProfile(user, { name = "", company = "" } = {}) {
  return {
    uid: user.uid,
    name: (name || user.displayName || "").trim(),
    company: (company || "").trim(),
    email: user.email || "",
    role: ROLE_EMPLOYEE,
    active: true,
  };
}

// Called once at signup (after updateProfile). Creates employee profile PENDING approval.
// Merge keeps it idempotent; does not touch role/active on an existing doc.
export async function saveSignupProfile(user, { name, company } = {}) {
  const ref = profileRef(user?.uid);
  if (!ref) return { saved: false, reason: "Firestore unavailable" };
  const snap = await getDoc(ref);
  const base = {
    name: (name || user.displayName || "").trim(),
    company: (company || "").trim(),
    email: user.email || "",
  };
  if (!snap.exists()) {
    // New signup: employee role, active: false (pending admin approval)
    await setDoc(ref, { uid: user.uid, ...base, role: ROLE_EMPLOYEE, active: false, createdAt: serverTimestamp() });
  } else {
    await setDoc(ref, base, { merge: true });
  }
  return { saved: true };
}

// Safety net: create a missing default employee profile. For legacy docs created before
// roles existed (missing both role+active), patch only those defaults. Never overwrites
// an existing role/access decision.
export async function ensureUserProfile(user) {
  const ref = profileRef(user?.uid);
  if (!ref) return null;
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const data = { ...defaultProfile(user), createdAt: serverTimestamp() };
    await setDoc(ref, data);
    return data;
  }
  const data = snap.data() || {};
  if (!("role" in data) && !("active" in data)) {
    const patch = { role: ROLE_EMPLOYEE, active: true };
    await setDoc(ref, patch, { merge: true });
    return { id: snap.id, ...data, ...patch };
  }
  return { id: snap.id, ...data };
}

export function subscribeUserProfile(uid, onProfile, onError) {
  const ref = profileRef(uid);
  if (!ref) { onProfile(null); return () => {}; }
  return onSnapshot(ref, (snap) => onProfile(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    (e) => { console.error("Profile subscription error:", e); if (onError) onError(e); });
}

// Admin: realtime list of all users.
export function subscribeAllUsers(onUsers, onError) {
  if (!db) { onUsers([]); return () => {}; }
  return onSnapshot(collection(db, "users"), (snap) => {
    onUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.name || a.email || "").localeCompare(b.name || b.email || "")));
  }, (e) => { console.error("Users subscription error:", e); if (onError) onError(e); });
}

export async function updateUserRole(uid, role) {
  if (!db || !uid) return;
  await updateDoc(doc(db, "users", uid), { role: role === ROLE_ADMIN ? ROLE_ADMIN : ROLE_EMPLOYEE });
}

export async function setUserActive(uid, active) {
  if (!db || !uid) return;
  await updateDoc(doc(db, "users", uid), { active: Boolean(active) });
}
