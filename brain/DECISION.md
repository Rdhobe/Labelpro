# DECISION — Decision Log

Format: `DEC-NNN` — title, date, status, context, decision, consequences. Append new entries; supersede, don't rewrite history.

---

## DEC-001 — Mirror the Vevij QR stack and layout
- **Date:** 2026-12-11 · **Status:** Accepted (scaffold implemented; sticker/Firestore parts later superseded by DEC-009/010)
- **Context:** Brief requires a new project "just like this QR code project" (`vevij_qr`).
- **Decision:** `npx create-next-app@latest vevij_stickers --js --no-typescript --tailwind --eslint --no-src-dir --no-app --import-alias="@/*" --use-npm`; Pages Router, JavaScript, no `src/`, no custom backend.
- **Consequences:** Next 16.5.1/React 19.3.1 scaffold; feature libs installed from the reference set (some now unused by target design — see DEC-009/010).

## DEC-002 — Approval gate and Firebase data placement
- **Date:** 2026-12-11 · **Status:** **Superseded by DEC-009** (no approval, no storage). Original options (dual approval/shared vs own project/`qr_requests` vs `sticker_requests`) are moot.
- **Remaining residue:** which Firebase project provides Auth (shared Vevij project vs new Stickers project) still to confirm at build time — Auth-only, so low impact; record the choice here when made.

## DEC-003 — Styling system parity (OPEN, low risk)
- **Date:** 2026-12-11 · **Status:** Proposed
- **Context:** Scaffold ships Tailwind 4; reference mainly uses `styles/globals.css` classes + inline styles.
- **Decision proposed:** Port reference `globals.css` as primary system for parity; Tailwind utilities only for new layout needs. Finalize at styling port (TASKS).

## DEC-004 — Super-admin allowlist handling
- **Date:** 2026-12-11 · **Status:** **Superseded by DEC-009** (no admin roles in Stickers).

## DEC-005 — Generator route name (ACCEPTED as implemented)
- **Date:** 2026-12-11 · **Status:** Accepted — implemented as `/stickers` (generator) + `/settings` (template editor) at build time; all redirects/links consistent.

## DEC-006 — Legacy QR canvas port
- **Date:** 2026-12-11 · **Status:** **Superseded by DEC-010** (no QR canvas at all; text-only stickers).

## DEC-007 — Admin surfaces
- **Date:** 2026-12-11 · **Status:** **Superseded by DEC-009** (no admin approval surfaces; template Settings UI instead — DEC-011).

## DEC-008 — ZIP download
- **Date:** 2026-12-11 · **Status:** Withdrawn/superseded in practice by DEC-010 (text stickers print directly; no ZIP in v1 scope).

## DEC-009 — No approval, no storage: direct generation (ACCEPTED)
- **Date:** 2026-12-11 · **Status:** Accepted (owner-confirmed)
- **Context:** Owner correction: *"architecture is not approval required"*; chose flow **"Direct generate, no storage"** over history/sync variants.
- **Decision:** Login → upload Excel → generate/print directly. No submit-for-approval, no admin roles/dashboards, no Firestore/request storage. Uploads live in browser memory only. Firebase is for Auth login only.
- **Consequences:** Supersedes DEC-002/004/007 and the earlier APPROVAL/Firestore design ([APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) is now a tombstone). Removes Firestore rules/index concerns. Template persistence is device-local (DEC-011).

## DEC-010 — Text-only stickers from attached BarTender canvas (ACCEPTED)
- **Date:** 2026-12-11 · **Status:** Accepted (owner-confirmed)
- **Context:** Attached canvas (BarTender, 100×40, TSC TTP-244 Pro) shows a text-only label: `WO.NO- …` / DESCRIPTION / sizes `… X … X … MM` / PROJECT / sub-line. Owner answered QR question with **"Text only, no QR"** and size line as **Width × Height × Thickness**.
- **Decision:** Stickers render the attached text layout by default (see [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) §2 line table); no QR bitmap/payload; `qrcode` rendering is not ported (installed package becomes unused — remove at build phase when project edits are in scope).
- **Consequences:** Supersedes DEC-006/008. Generation logic is template-line text rendering + auto-fit + thermal print.

## DEC-011 — Customizable via in-app template settings (ACCEPTED, mechanics proposed)
- **Date:** 2026-12-11 · **Status:** Accepted (owner-confirmed customization level: in-app template settings)
- **Context:** Owner: *"canvas and excel can be customizable"* — chose **in-app template settings** (select/map Excel columns, canvas lines/order, fonts, logo) without code changes, over code-config or per-upload-only options.
- **Decision:** Ship a Settings UI + template model (Excel mapping incl. `HIGHT` alias, canvas lines, label/logo) with attachment defaults; templates persist in browser **localStorage** with JSON import/export (no server sync, consistent with DEC-009).
- **Open details:** exact localStorage keying/versioning; logo supply/placement (sample logo sits above the label in BarTender — default placement TBD); settings route name (DEC-005). Confirm at build time; model in [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md).

## DEC-012 — Drag-and-drop template editor + static example.xlsx (ACCEPTED)
- **Date:** 2026-12-11 · **Status:** Accepted (owner-described editor vision; agent-optimized layout recorded)
- **Context:** Owner: *"canvas template can be editable with simple drag we can select and edit the sticker so we can fit all the columns present in excel… on export the example.excel show the default columns and one prefilled row."* Follow-ups confirmed: example file is **static** (like `vevij_qr`'s `public/example.xlsx`) with a **real** prefilled row; editor = **right sidebar** (all columns, size sliders, font, actions, sticker size, text editing) + **left sticker canvas** (drag text, select/resize, dragging a new column onto canvas adds its text element).
- **Decision:** Template editor is a positioned-element canvas editor (DEC-011 refined): drag columns from sidebar onto canvas, drag/resize elements, edit via sidebar. Ship the **above BarTender template as Default**; every Excel column is drag-addable so all columns can be fitted. Static `public/example.xlsx` (build phase) with default columns + one real row (canvas sample `707.48…`, QTY 1) — see [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) §8.
- **Consequences:** Canvas model changes from ordered lines to positioned elements (x/y/w/h per element). Editor becomes a P0 feature (was part of P0-4), not a later polish item.

## DEC-013 — Templates in Firestore settings/templates; default immutable; creator-only edit/delete (ACCEPTED)
- **Date:** 2026-12-11 · **Status:** Accepted (owner-confirmed)
- **Context:** Owner: default template must not be changeable (edits save as a new template); templates go in Firebase `settings -> templates`; asked where templates were stored (answer was browser localStorage only). Clarified via questions: single-doc `settings/templates`, everyone signed-in can select/use any template but **only its creator can edit/delete it**, and **import localStorage templates once**.
- **Decision:** Firestore doc `settings/templates` = `{templates:[...], version, updatedAt}` is the shared template library (seeded with built-in default on first load; local customs imported once, owned by importer). Each template carries `ownerId/ownerEmail`; built-in default has `isDefault:true`, owner null, and is **never written back** — saving edits to default (or someone else's) template forks a new template owned by the saver. Per-user active-template selection stays in localStorage. Uploads/stickers remain unstored (DEC-009 stands for those). Rules (`firestore.rules`): signed-in read/write of the doc with shape guard, delete denied; per-template owner/default enforcement is client-side because one aggregate doc can't express it in rules (documented limitation).
- **Consequences:** Supersedes DEC-011 persistence (localStorage-primary) and the storage half of DEC-009. Deploying `firestore.rules` + creating the Firestore DB are manual Firebase steps (TASKS P0-2). Runtime Firestore behaviour untested until env exists.

## DEC-014 — Per-user generation history in Firestore (ACCEPTED)
- **Date:** 2026-12-13 · **Status:** Accepted (owner request: *"store stickers data, to show history, one user data should not be visible to other user"*)
- **Decision:** Each successful generation saves one batch doc at `users/{uid}/sticker_history/{historyId}` (`lib/history.js`): normalized rows, full template snapshot, counts/failures, `userId/userEmail`, `serverTimestamp()` `createdAt`. Sticker PNGs are **not** stored — `/history` re-renders from rows+snapshot (immutable to later template edits). Rules: owner-only read/create/update/delete by uid path; other users denied. Uploads (raw Excel files) still never stored; DEC-009 stands for those.
- **Consequences:** Supersedes DEC-009's "nothing saved" for generation batches only. Oversized batches can hit Firestore's 1MiB doc limit — save failure is non-fatal with a user-facing warning (stickers still shown). Live two-user isolation test pending Firebase deploy (TESTCASE TC-HIST).

## DEC-015 — Full UI redesign: dark glass, sidebar shell, indigo-slate, compact (ACCEPTED)
- **Date:** 2026-12-13 · **Status:** Accepted (owner picks via questions)
- **Decision:** Owner chose **dark glass premium** style, **left sidebar shell** navigation, **indigo-slate** brand colors, and **compact pro** density (over light-minimal/vibrant/monochrome, top-bar, purple-blue-keep, spacious options). Implemented as design system v3: `components/AppShell.js` (fixed sidebar, mobile top-bar collapse), dark-glass cards/inputs/tables, indigo gradients, compact spacing, retained smooth CSS animations + reduced-motion support. All authenticated pages (Generator/History/Templates) migrated into the shell; landing/login standalone.
- **Consequences:** Supersedes DESIGN v2 styling and DEC-003's proposed globals-first parity (now: custom dark system, reference styling only as historical token source). Sticker canvas itself stays white for print fidelity.

## DEC-016 — Rebrand display name to Labelpro (ACCEPTED)
- **Date:** 2026-12-13 · **Status:** Accepted (owner: *"we are re-labelling the brand name as Labelpro"*)
- **Decision:** User-facing brand name changed **Vevij Stickers → Labelpro** everywhere: page title/meta, sidebar/landing/login logo alt text + footer copyright, root + app READMEs, firestore.rules comment, CSS header, and living brain docs (PRD, BRAIN, MEMORY, ARCHITECTURE, TEMPLATE/CANVAS/EXCEL/LOGIN logic headers, AGENTS/RULES/DESIGN). **Unchanged intentionally:** workspace folder + app folder names (`vevij Stickers/`, `vevij_stickers/`), npm package name, GitHub repo URL (`vevijstickers.git`), localStorage keys (`vevij-stickers-*` — renaming would orphan users' templates/active choice), logo image file (`public/logo.png` — no new Labelpro asset provided yet; swap the file to update everywhere), and historical CHANGES_LOG/DECISION entries.
- **Consequences:** If a Labelpro logo asset is supplied later, replace `vevij_stickers/public/logo.png` only. Folder/repo renames are separate deliberate operations if ever wanted.

## DEC-017 — Brand colors Navy/Blue/Orange, new logo, repo moved to Labelpro (ACCEPTED)
- **Date:** 2026-12-13 · **Status:** Accepted (owner provided palette + updated `public/logo.png`, instructed push to new repo)
- **Decision:** Brand palette **Navy #0B1F4B · Blue #0866E8 · Orange #FF8A00** replaces indigo-slate (DEC-015): `--grad` = Blue→Navy, gradient text/progress accent Blue→Orange, navy-based app backdrop with blue/orange glows, selection/focus in brand blue (tints derived only for dark-surface legibility). New Labelpro logo (blue/orange mark, navy/orange wordmark) replaces `vevij_stickers/public/logo.png` everywhere it is used; on dark surfaces it sits on a white backing chip (`.brand-logo`) so navy wordmark text stays readable. Git remote `origin` moved to **https://github.com/Rdhobe/Labelpro.git** (full history pushed; old `vevijstickers` repo untouched). No env files committed (verified by tree scan).
- **Consequences:** Supersedes DEC-015 palette portion (sidebar shell/compact density retained). DEC-016 rebrand (display name) ships in the same commit series.

## DEC-018 ? Dedicated /signup page with name/company profile (ACCEPTED)
- **Date:** 2026-12-14 ? **Status:** Accepted (owner: *"i want to add it signup for new users"*; selected dedicated route + extra fields + landing entry)
- **Context:** Registration previously existed only as a mode toggle on `/login`. Owner wants a dedicated signup route, visible entry points from the landing page, and additional name/company fields for new users.
- **Decision:** Add `pages/signup.js` at `/signup` ? full name (required), company (optional), email, password + confirm, validation + mapped Firebase errors; success ? `/stickers`. Full name ? Firebase Auth `displayName`; name/company/email ? Firestore `users/{uid}` profile doc (non-blocking on failure). `/login` becomes sign-in only and links to `/signup`; landing "Get Started" routes to `/signup`. App shell user chip prefers display name.
- **Consequences:** Self-registration is confirmed **open**. Deploy updated `firestore.rules` (P0-2). Extended by DEC-019 (roles/access, flat history).

## DEC-019 ? Simple roles/access + flat history collection (ACCEPTED)
- **Date:** 2026-12-14 ? **Status:** Accepted (owner: keep collections simple; first user marked ADMIN in DB; admin manages users/access and sees all work history; default role employee)
- **Context:** After signup, owner wants a simple model (no complicated nested trail), a manually-promoted first admin, admin management of users/access, admin visibility of all work history, and default employee role.
- **Decision:** **Simple model (2 data collections + templates):**
  - `users/{uid}` = `{uid, name, company, email, role, active, createdAt}`. `role` defaults to `employee`; `active` defaults to `true`. **First admin is set manually** in Firestore console (`role: "admin"`). No nested per-user history subcollection.
  - `history/{historyId}` = flat top-level collection `{userId, userName, userEmail, createdAt, templateId, templateName, templateSnapshot, rows, rowCount, stickerCount, intendedStickers, failures}` (PNGs still not stored).
  - `settings/templates` unchanged (DEC-013).
  **Access/UI:** `/admin` page (admins only) lists users, changes role employee/admin, enables/disables access, and views any user's saved history. Employees see only their own history. Disabled users are blocked in the app shell and by rules for history writes.
  **Rules:** owner creates own profile only as employee+active; owner cannot change own role/active; admin can manage users; history read = owner or admin, create/delete own (active) or admin.
- **Consequences:** Supersedes DEC-014's nested `users/{uid}/sticker_history/*` path (history is now flat). Old nested history docs (if any) are not auto-migrated and are no longer read by the UI. Updated `firestore.rules` must be deployed (P0-2). Admin bootstrap is manual by design (no in-app privilege escalation).

---
<!-- Template:
## DEC-NNN — Title
- **Date:** YYYY-MM-DD · **Status:** Proposed | Accepted | Superseded by DEC-XXX
- **Context:**
- **Decision:**
- **Consequences:**
-->
