# LOGIN_LOGIC — Authentication and Redirects

**Status: Implemented (code) 2026-12-11**, adapted from reference `vevij_qr` pattern (`lib/firebase.js` Auth-only + null-safe, `pages/login.js`, `pages/index.js`). Runtime sign-in needs Firebase `.env.local` (P0-2). Login is the only gate: any signed-in user can upload and generate directly — **no roles, no approval** (DEC-009; reference role/admin logic is superseded, see [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md)).

## 1. Firebase Setup — `lib/firebase.js` (port pattern)

Reference pattern to port (adapt: Auth only — the Stickers target does not use Firestore):

```js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword,
         signInWithEmailAndPassword, signOut } from "firebase/auth";
// NOTE: no getFirestore in Stickers target (DEC-009: no storage).
// Template settings persist in localStorage — see TEMPLATE_LOGIC.md §5.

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
```

- Config only from `NEXT_PUBLIC_FIREBASE_*` env vars (`.env.local`, gitignored); `getApps()` guard against duplicate init.
- Prerequisite: Firebase project with **Email/Password** provider enabled. (Whether Stickers shares the reference Firebase project or gets its own affects only these env values — DEC-002's storage question is moot now; confirm project choice at build time, see DECISION.)

## 2. Landing Redirect — `pages/index.js` pattern

- `onAuthStateChanged(auth, cb)`: signed-in → redirect to generator; signed-out → show landing (no flash of landing for signed-in users — spinner while unresolved). Unsubscribe on unmount.
- Generator route name in Stickers: `/stickers` proposed (DEC-005) — keep every redirect consistent with the shipped route.

## 3. Login / Register Page — `pages/login.js` pattern

One page, two modes (`isRegister`, default Sign In) with a **working mode toggle** (the reference bottom divider renders no toggle — port must add one).

Validation before submit (reference messages):

| Check | Message |
| --- | --- |
| Empty email/password | `Please fill in all fields` |
| Password < 6 chars | `Password must be at least 6 characters long` |
| Register: password ≠ confirm | `Passwords don't match` |

Submit: register → `registerWithEmail`, login → `loginWithEmail`; success redirects via auth listener (no local navigation needed); failure maps Firebase codes:

| Code | Message |
| --- | --- |
| `auth/email-already-in-use` | This email is already registered. Please sign in instead. |
| `auth/invalid-email` | Please enter a valid email address. |
| `auth/user-not-found` | No account found with this email. Please register first. |
| `auth/wrong-password` | Incorrect password. Please try again. |
| `auth/weak-password` | Password is too weak. Please choose a stronger password. |
| other | `err.message` fallback |

Already-signed-in users hitting `/login` are redirected to the generator. Password visibility toggles (`Eye`/`EyeOff`), labelled fields, loading state on submit — preserve the reference UX per [DESIGN.md](./DESIGN.md).

## 4. Generator Guard

- Generator page subscribes to `onAuthStateChanged`; signed-out users cannot use upload/generate/template-settings-save flows and are sent to `/login`. Signed-in users of **any** account generate directly — there is no per-user data to protect (nothing is stored server-side), so the guard is an access gate, not a data boundary.
- No `sessionStorage.adminUser`, no role resolution in Stickers.

## 5. Logout

```js
await logout().catch(() => {});   // swallow errors, always leave
router.push("/login");
```

## 6. App Chrome — `pages/_app.js` pattern

Globals CSS import, `<Head>` (title → "Vevij Stickers…"), route-change loader overlay — port per [DESIGN.md](./DESIGN.md).

## 7. Port Checklist (Stickers)

- [ ] Firebase project confirmed + Email/Password enabled; `.env.local` populated.
- [ ] `lib/firebase.js` (Auth-only exports above).
- [ ] Landing + login pages with validation/error table/toggle/redirects.
- [ ] Generator auth guard; logout to `/login`.
