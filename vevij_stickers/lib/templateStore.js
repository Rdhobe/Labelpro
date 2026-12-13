// lib/templateStore.js — Firestore templates store: settings/templates single doc (DEC-013).
// Doc shape: { templates: Template[], version: 1, updatedAt: ISO string }
// Permissions (client-enforced; rules require sign-in): everyone signed-in can select/use any
// template to generate; only a template's creator (ownerId === uid) can edit/delete it;
// the built-in default (isDefault) is never modified — edits fork into a new owned template.
// Per-user active template choice stays in localStorage. localStorage templates import once.
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import { createDefaultTemplate, loadTemplateState, sanitizeTemplate } from "./templates";

const MIGRATED_KEY = "vevij-stickers-templates-migrated-v1";
const ACTIVE_KEY = "vevij-stickers-active-template-v1";

function settingsRef() {
  return db ? doc(db, "settings", "templates") : null;
}

export function getLocalActiveId() {
  try { return typeof window !== "undefined" ? window.localStorage.getItem(ACTIVE_KEY) : null; } catch { return null; }
}
export function setLocalActiveId(id) {
  try { if (typeof window !== "undefined" && id) window.localStorage.setItem(ACTIVE_KEY, id); } catch { /* ignore */ }
}
function isMigrated() {
  try { return typeof window !== "undefined" && window.localStorage.getItem(MIGRATED_KEY) === "1"; } catch { return false; }
}
function markMigrated() {
  try { if (typeof window !== "undefined") window.localStorage.setItem(MIGRATED_KEY, "1"); } catch { /* ignore */ }
}

function localCustomTemplates(user) {
  const s = loadTemplateState();
  return s.templates
    .filter((t) => !t.isDefault)
    .map((t) => {
      const clean = sanitizeTemplate(t);
      if (!clean.ownerId && user) { clean.ownerId = user.uid; clean.ownerEmail = user.email || null; }
      return clean;
    })
    .filter(Boolean);
}

function cleanList(list) {
  const out = (list || []).map((t) => sanitizeTemplate(t)).filter(Boolean);
  if (!out.some((t) => t.isDefault)) out.unshift(createDefaultTemplate());
  return out;
}

// One-time fetch + seed/migrate. Falls back to localStorage state when Firebase is unavailable.
export async function fetchAndMigrateTemplates(user) {
  const ref = settingsRef();
  if (!ref) {
    const s = loadTemplateState();
    return { templates: cleanList(s.templates), source: "local" };
  }
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const initial = cleanList([createDefaultTemplate(), ...localCustomTemplates(user)]);
      await setDoc(ref, { templates: initial, version: 1, updatedAt: new Date().toISOString() });
      markMigrated();
      return { templates: initial, source: "firestore" };
    }
    let list = cleanList(snap.data().templates);
    if (!isMigrated() && user) {
      const ids = new Set(list.map((t) => t.id));
      const additions = localCustomTemplates(user).filter((t) => !ids.has(t.id));
      if (additions.length) {
        list = [...list, ...additions];
        try {
          await updateDoc(ref, { templates: list, updatedAt: new Date().toISOString() });
        } catch {
          await setDoc(ref, { templates: list, version: 1, updatedAt: new Date().toISOString() }, { merge: true });
        }
      }
      markMigrated();
    }
    return { templates: list, source: "firestore" };
  } catch (e) {
    console.error("Firestore templates load failed, falling back to localStorage:", e);
    const s = loadTemplateState();
    return { templates: cleanList(s.templates), source: "local", error: e };
  }
}

export function subscribeTemplates(onList) {
  const ref = settingsRef();
  if (!ref) return () => {};
  return onSnapshot(
    ref,
    (snap) => { if (snap.exists()) onList(cleanList(snap.data().templates)); },
    (e) => console.error("Templates subscription error:", e)
  );
}

export async function saveTemplates(templatesList) {
  const clean = cleanList(templatesList);
  const ref = settingsRef();
  if (!ref) {
    // Offline/unconfigured fallback: persist locally (previous behaviour).
    try { window.localStorage.setItem("vevij-stickers-templates-v1", JSON.stringify({ templates: clean, activeId: getLocalActiveId() })); } catch { /* ignore */ }
    return "local";
  }
  await setDoc(ref, { templates: clean, version: 1, updatedAt: new Date().toISOString() }, { merge: true });
  return "firestore";
}
