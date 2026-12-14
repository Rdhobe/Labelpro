# LOGIN_LOGIC — Authentication and Redirects

**Status: Implemented (code) 2026-12-11**, signup route added 2026-12-14 (DEC-018), adapted from reference `vevij_qr` pattern (`lib/firebase.js` Auth-only + null-safe, `pages/login.js`, `pages/signup.js`, `pages/index.js`). Runtime sign-in needs Firebase `.env.local` (P0-2). Login is the only gate: any signed-in user can upload and generate directly — **no roles, no approval** (DEC-009; reference role/admin logic is superseded, see [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md)).

## 1. Firebase Setup — `lib/firebase.js` (port pattern)

Reference pattern to port (adapt: Auth only — the Stickers target does not use Firestore):

```js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword,
         signInWithEmailAndPassword, signOut, updateProfile } from "firebase/auth";
// NOTE: shipped lib/firebase.js also exports `db` for templates/history/profile (DEC-013/014/018).
// Original DEC-009 text-only target had no Firestore; uploads/PNGs still never stored.

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const registerWithEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const loginWithEmail    = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const logout            = () => signOut(auth);
export const updateUserProfile = (user, displayName) => updateProfile(user, { displayName });
```

- Config only from `NEXT_PUBLIC_FIREBASE_*` env vars (`.env.local`, gitignored); `getApps()` guard against duplicate init.
- Prerequisite: Firebase project with **Email/Password** provider enabled. (Whether Stickers shares the reference Firebase project or gets its own affects only these env values — DEC-002's storage question is moot now; confirm project choice at build time, see DECISION.)

## 2. Landing Redirect — `pages/index.js` pattern

- `onAuthStateChanged(auth, cb)`: signed-in → redirect to generator; signed-out → show landing (no flash of landing for signed-in users — spinner while unresolved). Unsubscribe on unmount.
- Generator route name in Stickers: `/stickers` proposed (DEC-005) — keep every redirect consistent with the shipped route.

## 3. Login Page — `pages/login.js` (sign-in only, DEC-018)

Sign-in only since DEC-018; the old two-mode toggle is gone. Bottom link: "New here? Create account" → `/signup`.

Validation before submit:

| Check | Message |
| --- | --- |
| Empty email/password | `Please fill in all fields` |
| Password < 6 chars | `Password must be at least 6 characters long` |

Submit: `loginWithEmail`; success redirects via auth listener (no local navigation needed); failure maps Firebase codes:

| Code | Message |
| --- | --- |
| `auth/invalid-email` | Please enter a valid email address. |
| `auth/user-not-found` | No account found with this email. Please register first. |
| `auth/wrong-password` | Incorrect password. Please try again. |
| `auth/invalid-credential` | Incorrect email or password. Please try again. |
| `auth/operation-not-allowed` | Email/password sign-in is not enabled for this Firebase project. Enable it in the Firebase console. |
| other | `err.message` fallback |

Already-signed-in users hitting `/login` are redirected to the generator. Password visibility toggle (`Eye`/`EyeOff`), labelled fields, loading state on submit.

## 3b. Signup Page — `pages/signup.js` (DEC-018)

Dedicated route `/signup`; landing nav/hero/CTA "Get Started" and the login page both link here.

Fields: **Full Name** (required), **Company** (optional), Email, Password, Confirm Password (visibility toggles; autocomplete hints `name`/`organization`/`email`/`new-password`).

Validation before submit:

| Check | Message |
| --- | --- |
| Empty name | `Please enter your full name` |
| Empty email/password | `Please fill in all fields` |
| Password < 6 chars | `Password must be at least 6 characters long` |
| Password ≠ confirm | `Passwords don't match` |

Submit flow:
1. `registerWithEmail(email, password)` → `createUserWithEmailAndPassword`.
2. `updateUserProfile(user, name)` → Auth `displayName` (shown in the app-shell user chip; email fallback).
3. `saveSignupProfile(user, {name, company})` (`lib/profile.js`) → private Firestore doc `users/{uid}` `{name, company, email, createdAt}` (merge write). **Non-fatal:** a Firestore/rules failure is logged and signup continues; the Auth account + display name still exist.
4. `router.push("/stickers")` after profile writes (a `submitting` ref prevents the auth listener from redirecting mid-save).

Failure map: `auth/email-already-in-use` → "This email is already registered. Please sign in instead."; `auth/invalid-email`; `auth/weak-password`; `auth/operation-not-allowed`; other → `err.message`.

Already-signed-in visitors to `/signup` are redirected to the generator. Profile data is owner-only; see [DATABASE.md](./DATABASE.md) §1c and [SECURITY.md](./SECURITY.md).

## 4. Generator Guard

- Generator page subscribes to `onAuthStateChanged`; signed-out users cannot use upload/generate/template-settings-save flows and are sent to `/login`. Signed-in users of **any** account generate directly — there is no per-user data to protect (nothing is stored server-side), so the guard is an access gate, not a data boundary.
- No `sessionStorage.adminUser`, no role resolution in Stickers.

## 5. Logout

```js
await logout().catch(() => {});   // swallow errors, always leave
router.push("/login");
```

## 6. App Chrome — `pages/_app.js` pattern

Globals CSS import, `<Head>` (title → "Labelpro…"), route-change loader overlay — port per [DESIGN.md](./DESIGN.md).

## 7. Port Checklist (Stickers)

- [ ] Firebase project confirmed + Email/Password enabled; `.env.local` populated; `firestore.rules` deployed (incl. profile doc).
- [ ] `lib/firebase.js` (Auth exports above).
- [ ] Landing + login + signup pages with validation/error tables/redirects (DEC-018).
- [ ] Generator auth guard; logout to `/login`.
