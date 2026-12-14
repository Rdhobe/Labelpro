# CHANGES_LOG — Verified Change History

Only verified changes are recorded here. Dates are real; statuses use the [README.md](./README.md) vocabulary.

## 2026-12-11 — Project created: folders, scaffold, brain documentation

- Created workspace `C:\projects\vevij Stickers\` with `brain/` and `vevij_stickers/` folders (initial request: folders only, "not starting building project yet").
- On follow-up instruction ("use npx create…"), scaffolded the app with:
  `npx --yes create-next-app@latest vevij_stickers --js --no-typescript --tailwind --eslint --no-src-dir --no-app --import-alias="@/*" --use-npm`
  run from `C:\projects\vevij Stickers\`. Result verified: `vevij_stickers/package.json` — next 16.5.1, react/react-dom 19.3.1, tailwindcss 4.3.3 (+ `@tailwindcss/turbopack`), eslint ^10, eslint-config-next 16.5.1; scripts `dev/build/start/lint`; 348 packages installed by the scaffolder, 0 vulnerabilities reported; git repo initialized inside `vevij_stickers/` by create-next-app. npm warned ESLint 10 requires Node ^22.13.0+ (machine: v22.11.0) — EBADENGINE warnings only, install completed.
- Installed feature dependencies in `vevij_stickers/` with `npm install firebase qrcode xlsx lucide-react` (same library set as `vevij_qr/package.json`). Verified complete 2026-12-11: `package.json`/`package-lock.json` updated and all four packages present in `node_modules`. Resolved versions: firebase ^13.5.0 (reference ^12.2.1), qrcode ^1.5.4, xlsx ^0.18.5, lucide-react ^1.90.0 (reference ^0.544.0) — newer majors for firebase/lucide, recorded in [INTEGRATIONS.md](./INTEGRATIONS.md). Scaffold verification run 2026-12-11: `npm run build` **passes** (Next.js 16.5.1 Turbopack; routes `/`, `/_app`, `/404`, `/api/hello`). `npm run lint` failed on the first attempt (`'eslint' is not recognized…`) while the background install was still settling, then **passes** clean on re-run. Discrepancy noted: `package.json` declares eslint `^10`, but `npm ls eslint` shows eslint@9.39.5 installed (deduped under eslint-config-next@16.5.1) — lint passes with the installed tree; reconciliation tracked in TASKS P2-11.
- Studied the reference implementation `C:\projects\vevij QR\vevij_qr\` (`lib/firebase.js`, `pages/index.js`, `pages/login.js`, `pages/qr.js`, `pages/admin_approval.js`, `pages/_app.js`, `styles/globals.css`, `firestore.rules` QR section, `package.json`, reference README) **without modifying it**.
- Created the full `brain/` documentation set (23 files): standard set — `README.md`, `BRAIN.md`, `AGENTS.md`, `PRD.md`, `Project requirements.md`, `FEATURES.md`, `FLOW.md`, `ARCHITECTURE.md`, `DECISION.md` (DEC-001…008, open ones marked), `RULES.md`, `SECURITY.md`, `DESIGN.md`, `DATABASE.md`, `API.md`, `INTEGRATIONS.md`, `TESTCASE.md`, `TASKS.md`, `CHANGES_LOG.md`, `MEMORY.md` — plus dedicated logic specs ported from the reference: `LOGIN_LOGIC.md`, `EXCEL_LOGIC.md`, `CANVAS_LOGIC.md`, `APPROVAL_LOGIC.md`.
- **Not done (by design):** no feature code ported, no Firebase project/env created, no tests added, nothing committed or pushed. Feature statuses are Reference/Planned per [FEATURES.md](./FEATURES.md).

## 2026-12-11 (later) — Architecture correction: no approval, text-only customizable stickers (brain-only)

Owner corrections with attachments (BarTender canvas photo; Excel format screenshot), confirmed via questions. **Project folder not touched in this revision** (`vevij_stickers/` unchanged); only `brain/` updated. No build/lint run in this revision (brain-only), so scaffold verification status is unchanged from the entry above.

- **Confirmed answers:** QR on sticker → **text only, no QR**; size line → **Width × Height × Thickness**; customization → **in-app template settings**; flow/storage → **direct generate, no storage**.
- **DEC-009** (no approval, no storage, Auth-only Firebase) supersedes DEC-002/004/007; **DEC-010** (text-only stickers from BarTender sample) supersedes DEC-006/008; **DEC-011** (in-app templates, localStorage + JSON import/export) added. Recorded in [DECISION.md](./DECISION.md).
- **Rewritten specs:** [EXCEL_LOGIC.md](./EXCEL_LOGIC.md) (default format from screenshot incl. `HIGHT` alias + `THICKNESS` required by size line, template mapping), [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) (attached BarTender text layout transcribed line-by-line, TSC TTP-244 Pro 100×40), new [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md), [LOGIN_LOGIC.md](./LOGIN_LOGIC.md) (Auth-only, no roles), [ARCHITECTURE.md](./ARCHITECTURE.md), [FLOW.md](./FLOW.md), [PRD.md](./PRD.md), [DATABASE.md](./DATABASE.md) (none/localStorage), [API.md](./API.md) (no Firestore), [FEATURES.md](./FEATURES.md), plus consistency updates to BRAIN, README, AGENTS, RULES, SECURITY, DESIGN, INTEGRATIONS, TESTCASE, TASKS, MEMORY, Project requirements.
- [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) replaced with a superseded tombstone.
- Open details logged, not silently decided: logo placement/supply (DEC-011), localStorage keying mechanics, route names (DEC-005), Firebase project choice for Auth (DEC-002 residue), self-register vs invite-only.

## 2026-12-11 (later still) — Drag-and-drop template editor + static example.xlsx (brain-only)

Owner described the editor vision (agent may optimize): **right sidebar** with all columns, size sliders, font/action items, sticker size, text-edit controls; **left sticker canvas** where elements can be dragged/adjusted, selected/resized, font-styled, and **dragging a new column onto the canvas adds that column's text element**. Confirmed follow-ups: example Excel is a **static file** (like `vevij_qr`'s `public/example.xlsx`) with a **real** prefilled row (not generic); the attached sticker/Excel already provided need no re-upload. **Project folder untouched** — brain only; no build run this revision.

- **DEC-012** added (refines DEC-011): positioned-element canvas model (x/y/w/h per element) replaces ordered-lines; editor layout/interactions spec'd in [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) §§2,4,6 with agent optimizations (selection handles, snap/clamp proposed, layers list, Delete/duplicate, explicit Save).
- [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) rewritten around positioned elements + editor preview = print render.
- **Static `example.xlsx` spec** (TEMPLATE_LOGIC §8): `public/example.xlsx`, default columns incl. `THICKNESS`, one real row from the canvas sample (`707.48 | MAIN DOOR FRAME | 2345 | 1080 | 223 | KUMAR PROPERTIES | blank | 1`). File creation is build-phase work.
- Consistency updates: EXCEL_LOGIC, FEATURES (F-06/F-07/F-15), TESTCASE (TC-TPL-03…10 drag cases, TC-XL-08), TASKS (P0-4/P0-5/P0-6), BRAIN, PRD (FR-3/FR-4), FLOW, ARCHITECTURE, DESIGN, DATABASE, API, RULES, MEMORY, README.
- Still open (logged, not decided): logo placement/supply, exact localStorage keying, Save-vs-autosave mechanics, route names.

## 2026-12-11 (implementation) — Full project implemented in vevij_stickers/

Owner: *"implement the project as per our discussion, go ahead."* Implemented Dec-009/010/011/012 spec in `vevij_stickers/`:

- **Libs:** `lib/firebase.js` (Auth only, guarded when env missing), `lib/templates.js` (default template from attachments, localStorage load/save/sanitize/validate, SAMPLE_ROW), `lib/excel.js` (template header mapping incl. `HIGHT` alias, type/required validation, positive-integer QTY), `lib/sticker.js` (positioned-element canvas render 8px/mm, auto-fit, generation loop, thermal print popup).
- **Pages:** `/` landing (lucide `Sticker` icon), `/login` (register toggle fixed vs reference), `/stickers` (upload/preview/generate/print + example download + settings link), `/settings` (drag editor: left canvas select/drag/resize/drop-column, right sidebar columns/size slider/font/actions/layers/sticker-size, mapping editor, Save/New/Duplicate/Delete/Reset, JSON export/import), `_app.js` (head + route loader). `styles/globals.css` ported (reference tokens/classes + editor styles; Tailwind import retained).
- **Static example:** `scripts/generate-example.mjs` → `public/example.xlsx` (default columns incl. THICKNESS + 1 real row `707.48…`, QTY 1). `.env.example` added; project `README.md` replaced with setup/usage. `qrcode` uninstalled (P2-10).
- **Verification (actual):** `npm run lint` initially failed with 5 `react-hooks/set-state-in-effect` errors — fixed via auth-loading initial state (`useState(Boolean(auth))`) + targeted disables only on the two localStorage-hydration setStates; re-run **lint clean**. `npm run build` **passes** (routes `/`, `/login`, `/settings`, `/stickers`, `/api/hello`). Production-server smoke: `/`, `/login`, `/stickers`, `/settings`, `/example.xlsx` all **HTTP 200** (example 16,836 bytes). Script-verified example.xlsx headers/row and default format resolution (`WO.NO- 707.48`, `1080 X 2345 X 223 MM`, …). Temp verify script deleted after use.
- **Not verified / pending:** real Firebase sign-in (no `.env.local` values exist yet — P0-2), drag-editor interaction in a browser, canvas rendering in a browser, physical TSC print. `engines.node >=24.12.0` now in package.json (firebase 13 metadata) vs dev Node v22.11.0 — build passes with EBADENGINE warnings (P2-11). npm uninstall re-audit reported 8 vulnerabilities (7 moderate, 1 high) in transitive deps.
- Brain statuses updated (FEATURES/TASKS/BRAIN/TESTCASE/MEMORY/INTEGRATIONS): F-02…F-15 implemented-in-code; manual QA items remain in TESTCASE §0 pending list.

## 2026-12-12 — Templates moved to Firestore settings/templates; default locked, creator-only edit/delete

Owner instructions + clarifications (single doc `settings/templates`; all users can use templates, only creator edits/deletes; import local once; default edits save as new). Brain + project updated; **previously templates were stored only in browser localStorage** (`vevij-stickers-templates-v1`).

- **DEC-013** added (supersedes localStorage-primary persistence in DEC-011 and storage half of DEC-009; uploads remain unstored).
- **Code:** `lib/firebase.js` now also exports Firestore `db`; new `lib/templateStore.js` (fetch/seed/migrate-once/subscribe/save for `settings/templates`, local fallback, per-user active id in localStorage); `lib/templates.js` gains `ownerId/ownerEmail`, `isEditableBy`, `ownedClone` (sanitize forces default owner null). `pages/settings.js`: Firestore source banner, lock banner for default/others' templates, **Save forks a new owned template when not creator/default**, Delete only for creator-owned customs, Duplicate/Import become owned by saver, template dropdown shows owner/use-only labels. `pages/stickers.js`: shared template list via subscription + template selector (per-user active choice). `firestore.rules` + `firebase.json` added (signed-in, shape-guarded, doc-delete denied; per-template ownership client-enforced — documented limitation). Project README updated (Firestore DB + rules deploy steps).
- **Verification (actual):** pure-logic script — default not editable, fork owned by creator with copy naming, other user cannot edit, sanitize forces default owner null, validate(default) clean (temp script deleted); `npm run lint` clean after fixing one apostrophe entity error; `npm run build` passes; prod-server smoke `/stickers` + `/settings` HTTP 200. **Not yet verified:** live Firestore seed/migration/rules and two-user permissions (needs Firebase project/env — TASKS P0-2), browser drag QA.
- Brain synced: TEMPLATE_LOGIC §7, DATABASE, SECURITY, API, ARCHITECTURE, BRAIN, FEATURES (F-08), PRD (FR-3), FLOW, TESTCASE (TC-TPL-11…13 + log), TASKS (P0-2), MEMORY, README index.

## 2026-12-12 (later) — Minimal firestore.rules confirmed for Stickers

Rewrote `vevij_stickers/firestore.rules` as a clean minimal ruleset (same semantics as DEC-013 set): only `settings/templates` (signed-in read; signed-in create/update with field/list shape guard; doc delete denied), all other paths denied. No ERP/reference collections. `firebase.json` already points at it. Deploy via console paste or `firebase deploy --only firestore:rules` (TASKS P0-2).

## 2026-12-12 (later still) — UI overhaul v2 + canvas selection fix + always-visible template picker

Owner feedback from screenshots: (1) text on settings canvas not selectable, (2) no template dropdown on generator, (3) all pages need modern/stylish UI with smoother animations.

- **Selection bug:** stage `onPointerDown` cleared selection on bubble after element handler set it. Fixed: element `startMove` now `stopPropagation()`; stage deselects only when `e.target === e.currentTarget` (empty canvas). Selected element shows solid outline + resize handle + field/font-size tag; hover outline; dotted stage grid.
- **Template picker:** was conditional on `allTemplates.length > 1` (hidden with only Default). Now an always-visible glass template bar on `/stickers` with select (always rendered), size/elements/owner badges; selection still per-user local active id.
- **Design system v2:** `styles/globals.css` rewritten — animated gradient backdrop with orbs/grid (`.app-bg` in `_app.js`), glass bars, gradient-text hero with floating sample-sticker mock, gradient-gradient buttons with inline-flex icon+text (fixes stacked icon/text buttons), fadeUp/popIn/float/shimmer/pulse animations, hover lifts on cards/figures/chips, focus rings, custom scrollbars, `prefers-reduced-motion` kill-switch. Excel dropzone with drag-over state on generator. Settings sidebar sticky. Login card pop-in + glow.
- **Verification:** lint clean, build passes, prod smoke all routes HTTP 200. Owner manual retest: canvas select/drag/resize, dropdown with single template, dropzone.

## 2026-12-13 — Private per-user generation history (Firestore)

Owner request: store sticker data to show history; one user's data must not be visible to others.

- **DEC-014:** batches saved at `users/{uid}/sticker_history/{id}` (rows + template snapshot + counts; PNGs/raw file never stored, re-rendered on demand). Supersedes DEC-009 no-storage for batches only.
- **Code:** `lib/history.js` (`saveGenerationRecord` after successful generate in `/stickers` with non-fatal warning on failure, `subscribeHistory` own-subcollection realtime, owner delete); new `/history` page (list, view rows, re-generate+print from snapshot, delete own, empty/error states); History nav on generator+settings. `firestore.rules`: owner-only `users/{userId}/sticker_history/{historyId}` (uid match), users doc itself denied, other paths unchanged.
- **Verification:** lint clean, build passes (`/history` route added), prod smoke `/history /stickers /settings` HTTP 200. **Pending:** live Firestore two-user isolation/save/reprint test after rules deploy + browser QA (TC-HIST-01…07).
- Brain synced: DECISION, DATABASE (§1b), SECURITY, API, FEATURES (F-17), FLOW, EXCEL_LOGIC §4, TESTCASE, TASKS, MEMORY.

## 2026-12-13 (later still) — Full UI redesign v3: dark glass, sidebar shell, indigo-slate, compact

Owner picked via questions: dark glass premium, left sidebar shell, indigo-slate colors, compact pro density (DEC-015).

- **New shell:** `components/AppShell.js` (228px fixed sidebar: brand, Generator/History/Templates nav with active gradient state, user chip + Logout; collapses to top bar <900px). `/stickers`, `/history`, `/settings` migrated (old per-page headers/logout removed); landing/login standalone.
- **Design system v3:** `styles/globals.css` rewritten — indigo (#6366f1→#4338ca) gradients on slate-950/900 glass, dark inputs/tables/chips/badges, compact spacing (cards 1.2rem, 13–14px controls), retained fade/pop/float/shimmer motion + reduced-motion. Sticker stage stays white with dotted grid, hover/selection outlines and tag (v2 selection fix retained).
- **Verification:** lint clean, build passes, prod smoke `/ /login /stickers /history /settings` all HTTP 200. Owner visual QA pending (hard-refresh).

## 2026-12-12 (later still) — Git consolidated into one root repo

Owner ran `git init` at workspace root; `git add .` warned "adding embedded git repository: vevij_stickers" (nested repo from create-next-app). Fixed: verified inner repo held only scaffold initial commit (all implementation uncommitted) → removed `vevij_stickers/.git`, added root `.gitignore` (`node_modules/`, `.next/`, `.env*` except `.env.example`, logs/OS), `git rm --cached -f vevij_stickers`, re-added — **62 files staged** (brain + app incl. `firestore.rules`, `public/example.xlsx`), zero `node_modules`/`.next`/`.env` files staged (verified via `git ls-files` + `git check-ignore`). Not committed yet (awaiting owner). LF→CRLF warnings are harmless autocrlf notices.

## 2026-12-13 (later still) — Initial commit pushed to GitHub (no env files)

Committed staged root repo (61 files) as `b9da3e3` "feat: Vevij Stickers - login, Excel upload, drag template editor, thermal print and private history" and pushed `master` to https://github.com/Rdhobe/vevijstickers.git (new branch, tracking set). **No env files committed** (verified: `git ls-tree HEAD` has zero `.env*` paths; staged-content grep for API-key pattern `AIza` clean). `vevij_stickers/.env.example` (blank keys) was deliberately unstaged at owner's "dont commit env's" instruction and remains untracked on disk. Real `.env`/`.env.local` stay gitignored.

## 2026-12-13 (later still) — Logo everywhere, root README, landing redesign

- **Root `README.md`** created for GitHub (logo header, features, Excel format table, setup/Firebase steps, structure, link to brain/). Note this supersedes the earlier "no env files" staging choice only for docs — real `.env` files remain gitignored; `.env.example` stays untracked locally unless owner commits it.
- **Logo placement:** sidebar brand (`components/AppShell.js` — img replaces lucide badge), landing nav + footer, login header, favicon (`/logo.png` in `_app.js`; loader already used it).
- **Landing redesigned** (was generic): glass nav, product hero (Excel→sticker copy + floating sample sticker with feature chips), stat strip, 3-step how-it-works, bento features with mini drag-editor mock, CTA/footer. Auth redirect logic unchanged.
- **Verification:** lint clean, build passes, prod smoke `/` + `/logo.png` HTTP 200 (11,818 bytes; favicon link present in HTML). Not committed/pushed yet (awaiting owner).

## 2026-12-13 (later still) — Rebrand to Labelpro

Owner: *"we are re-labling the brand name as Labelpro."* Display brand renamed Vevij Stickers → **Labelpro** across UI (title, logo alts, footer), root/app READMEs, rules/CSS comments, and living brain docs (DEC-016). Intentionally unchanged: folder names, npm package name, GitHub repo URL, localStorage keys, logo image file, historical changelog entries. Verified via git grep (only paths/URLs/history retain old name) + lint/build/smoke in same session. Not committed yet.

## 2026-12-13 (later still) — Brand colors + new logo; pushed to Labelpro repo

Owner provided palette (Navy #0B1F4B · Blue #0866E8 · Orange #FF8A00), updated `public/logo.png` (Labelpro wordmark), and instructed push to https://github.com/Rdhobe/Labelpro.git (DEC-017). Palette applied across `styles/globals.css` + page hexes (indigo remnants zero by grep): primary gradient Blue→Navy, gradient-text/progress Blue→Orange, navy backdrop orbs, brand-blue selection/focus. Logo now sits on white backing chip (`.brand-logo`) for navy-wordmark legibility on dark. This commit also carries the pending DEC-016 rebrand (Labelpro display name) changes. Remote origin switched to Labelpro.git; env files excluded (tree scan zero `.env*`).

## 2026-12-14 — Dedicated signup page + name/company profile (DEC-018)

Owner: *"i want to add it signup for new users"* — clarified to: dedicated `/signup` route, extra name/company fields, landing entry point.

- **New page:** `vevij_stickers/pages/signup.js` — full name (required), company (optional), email, password + confirm (visibility toggles, autocomplete); validation + mapped Firebase errors; `submitting` ref prevents the auth listener from redirecting before profile writes; success → `/signup` → `/stickers`.
- **Code:** `lib/firebase.js` exports `updateUserProfile` (`updateProfile` → Auth displayName); new `lib/profile.js` (`saveSignupProfile` → owner-only Firestore `users/{uid}` doc `{name, company, email, createdAt}`, non-fatal on failure); `pages/login.js` simplified to sign-in only with "Create account" → `/signup`; landing nav/hero/CTA "Get Started" → `/signup` (Login unchanged); `components/AppShell.js` user chip prefers `displayName`, email fallback.
- **Rules:** `firestore.rules` — `users/{userId}` now owner-only read/create/update with shape guard (`name,company,email,createdAt`, `name is string`), delete denied (was blanket deny); `sticker_history` rule unchanged.
- **Verification:** `npm run lint` clean; `npm run build` passes (`/signup` in route list); production smoke on port 3100 — `/ /login /signup /stickers /settings /history` all HTTP 200; server stopped after test. **Pending:** live signup + profile-doc save after Firebase env/rules deploy (P0-2); browser form QA.
- **Docs updated:** DECISION (DEC-018), LOGIN_LOGIC (§3, §3b, §7), API (routes/auth/profile calls), DATABASE (§1c), SECURITY (auth/data/open items), FEATURES (F-04, F-18), TASKS (P0-2/P0-3), MEMORY, BRAIN.

## Template for future entries

```
## YYYY-MM-DD — Short title
- What changed (with file paths).
- Verification actually performed (commands run + observed results, manual browser/printer checks).
- Docs updated.
```
