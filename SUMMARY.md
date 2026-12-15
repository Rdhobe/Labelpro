# Summary — Commit f97074e

## What was committed & pushed to Git

All brain/docs and `vevij_stickers/` code changes were `git add`‑ed and committed with message:

```
feat: signup flow, simple roles/admin, and flat history
```

### Brain docs (updated sections)
- **DECISION.md** — DEC-018 (dedicated `/signup`); added DEC-019 (simple roles, flat history, manual first admin)
- **DATABASE.md** — simple model: `users/{uid}` + flat `history/{id}`; rules and access notes
- **API.md** — routes `/signup`, `/login`, `/stickers`, `/settings`, `/history`, `/admin`; profile + history contracts
- **SECURITY.md** — roles/admin, flat history read rules, open items
- **FEATURES.md** — F-18 updated; new F-19 (roles/access + admin page) implicit
- **TASKS.md** — P0-2 now mentions updated firestore.rules + first admin bootstrap
- **CHANGES_LOG.md** — new entry with build smoke results
- **BRAIN.md**, **MEMORY.md**, **FLOW.md**, **DATABASE.md**, **ARCHITECTURE.md**, **README.md** — all synced

### New / changed code in `vevij_stickers/`
| File | Purpose |
|------|---------|
| `lib/profile.js` | `saveSignupProfile` (creates employee+active doc); `ensureUserProfile` self-heals legacy docs; `subscribeUserProfile` / `subscribeAllUsers` |
| `lib/history.js` | `saveGenerationRecord` writes flat `history/{id}`; `subscribeUserHistory`; new `subscribeAllHistory` for admins |
| `pages/signup.js` | Full name (required), Company (optional), Email/Password, validation + mapped Firebase errors; success → `/stickers` |
| `pages/login.js` | Sign‑in only; “New here? Create account → /signup” |
| `pages/admin.js` | Admin page: lists all users, role dropdown, enable/disable access, **All work history** (all users’ batches), **Templates** list. Roles dropdown appears only for other users (your own row shows read‑only badge). |
| `pages/history.js` | Shows own history; simplified (private + admin can view anyone’s from `/admin`). |
| `pages/index.js` | Landing/CTA “Get Started” → `/signup`; login stays `/login`. |
| `pages/stickers.js` | Updated references: flat history + rules status. |
| `components/AppShell.js` | User chip shows `displayName || email`. |
| `styles/globals.css` | Dark `color-scheme` + select/option dark styling so dropdowns are visible. |
| `firestore.rules` | Owner‑only read/create/update on `users/{uid}`; flat `history/{id}` read: owner or admin; create: signed-in + active user; delete: owner (active) or admin. All other paths denied. |
| `.env.example` | Kept (has the 6 Firebase web‑config fields needed for the build). |

### Key decisions (recorded in brain)
- **Simple model:** 2 collections — `users/{uid}` (profile + role + access) + flat `history/{id}` (work batches). No nested `users/{uid}/sticker_history/*` path.
- **Default role = employee**, `active = true` — first user who signs up becomes admin only after manually setting `users/{uid}.role = "admin"` in the Firebase Console (no in‑app privilege escalation; this is intentional by design).
- **Self‑registration open** — anyone can `/signup`. Company is optional; name → Auth `displayName`.
- **Admin page `/admin`** is admin‑only; it shows all users, lets change role employee/admin, enable/disable access, and view any user’s work history / all templates.
- **No service‑account key needed** for the current flow. Users sign up via the browser `/signup` (web SDK) or via Firebase Console “Add user”. A service account + backend is only needed later if you want an in‑app “create user” button for admins.

### Verified
- `npm run lint` — clean (no errors)
- `npm run build` — passes (8 static pages incl. `/signup`, `/admin`; Turbopuck + TypeScript OK)
- Production server smoke on port 3100: `/ /login /signup /stickers /settings /history` → all **HTTP 200**

### What you need to do next (outside git)
1. **Enable Email/Password** in Firebase console (you said done).
2. **Deploy Firestore rules**: `firebase deploy --only firestore:rules` (or paste `vevij_stickers/firestore.rules` into Firestore → Rules → Publish).
3. After the first user signs up, **set that user’s admin role**: open Firestore → `users/{uid}` → add field `role: "admin"` (keep `active: true`). That user then gets the Admin nav entry and `/admin` access.
4. Run `npm run dev` and test: `/signup` creates account → `/stickers` → `/history` shows user’s own batches. `/admin` (as admin) lists users, changes roles, views all history and templates.
