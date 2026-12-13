# API — Routes and Client Calls

**Status:** Implemented (code) 2026-12-11, revised DEC-013. No custom backend. Surfaces are (1) Next.js page routes, (2) Firebase Auth calls, (3) Firestore `settings/templates` doc for templates, (4) browser APIs + localStorage (active-template choice / fallback).

## 1. Page Routes (Pages Router)

| Route | Purpose | Auth |
| --- | --- | --- |
| `/` | Landing; redirects signed-in users to generator | Public (bounces signed-in) |
| `/login` | Sign-in/register (one page, mode toggle) | Public (bounces signed-in) |
| `/stickers` (proposed, DEC-005) | Generator: auth guard, upload+preview, generate, print | Signed-in required (effect guard) |
| `/settings` (proposed name) | Template Settings UI (mapping/canvas/label editors, import/export) | Signed-in required |
| `/history` | Private generation history list (view rows, re-generate/print, delete own) | Signed-in required (own records only) |
| `_app.js` / `_document.js` | App shell + route loader | n/a |
| `/example.xlsx` (static, from `public/`) | Downloadable sample: default columns + one real prefilled row (DEC-012) | Public static file |

There is **no** `/admin_approval` route and no `pages/api/*` handlers in the target design.

## 2. Firebase Auth Calls

| Call | Contract |
| --- | --- |
| `createUserWithEmailAndPassword` via `registerWithEmail` | Register mode |
| `signInWithEmailAndPassword` via `loginWithEmail` | Sign-in mode |
| `signOut` via `logout` | Logout → `/login` |
| `onAuthStateChanged` | Landing/login redirects + generator guard; unsubscribe on unmount |

(Full behaviour: [LOGIN_LOGIC.md](./LOGIN_LOGIC.md).)

## 3. Firestore Templates Calls (`settings/templates` doc, DEC-013)

| Call | Contract |
| --- | --- |
| `getDoc(doc(db,"settings","templates"))` | Load shared templates; seed doc with Default Template (+ import local customs once) if missing |
| `setDoc(ref, {templates, version:1, updatedAt}, {merge:true})` | Save template library (creator edits, forks of default/others' templates, import/duplicate/delete-by-creator) |
| `updateDoc(...)` | Migration merge path when doc exists but local customs not yet imported |
| `onSnapshot(ref, ...)` | Realtime template list in Generator/Settings (does not clobber an in-progress edit in Settings) |

Rules: `firestore.rules` (signed-in read/write, shape-guarded, doc delete denied). Owner/default enforcement is in app code — see [DATABASE.md](./DATABASE.md)/[SECURITY.md](./SECURITY.md).

### Per-user history calls (`lib/history.js`, DEC-014)

| Call | Contract |
| --- | --- |
| `addDoc(collection(db,"users",uid,"sticker_history"), {...})` | After successful generation: rows + template snapshot + counts, `serverTimestamp()` |
| `onSnapshot(query(col, orderBy("createdAt","desc")))` | `/history` realtime list — scoped to own subcollection only |
| `deleteDoc(doc(db,"users",uid,"sticker_history",id))` | Owner delete from History page |
| Rules | `users/{userId}/sticker_history/{id}`: all ops only if `auth.uid == userId`; other users denied |

## 4. Browser APIs (no network)

| Surface | Use |
| --- | --- |
| `FileReader.readAsArrayBuffer` + `XLSX.read(data,{type:"array"})` | Excel parsing with template mapping — [EXCEL_LOGIC.md](./EXCEL_LOGIC.md) |
| Canvas 2D (`fillText`/`measureText`/`toDataURL`) | Text sticker rendering + auto-fit — [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) |
| `window.open` + `document.write` + `window.print()` | Thermal print popup |
| `localStorage` | Per-user active template id + template fallback/migration source only |
| `Blob`/anchor download (optional) | Template JSON export |

## 5. Environment Contract

`NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` — for Firebase init (`lib/firebase.js`: Auth + Firestore). Ship a blank `.env.example`; never commit `.env.local`.

## 6. Explicit Non-APIs

- No REST endpoints, no file uploads to any server; Firestore is used only for `settings/templates` (DEC-013) and per-user `users/{uid}/sticker_history` (DEC-014).
- Raw Excel files and sticker PNGs are never persisted; history stores normalized rows + template snapshot and re-renders (DEC-009 as narrowed by DEC-014).
