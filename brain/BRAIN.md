# BRAIN — Project Knowledge Index

**Project:** Labelpro
**Status:** MVP implemented (code complete, lint+build+server smoke pass) — runtime pending: Firebase env (P0-2), browser drag/print QA, physical TSC test
**Last updated:** 2026-12-14

## Project Purpose

Factory staff sign in, upload a frame-size Excel sheet, and directly generate + print **text stickers** (100×40mm thermal labels for a TSC TTP-244 Pro) — replacing manual BarTender label editing. Excel column mapping and the sticker canvas are **customizable in-app via templates**, with defaults taken from the owner's attached Excel and BarTender canvas samples.

```
Login → (Template Settings) → Upload Excel → Preview → Generate text stickers → Print
        no approval · nothing stored server-side · templates in localStorage
```

Default size line: `{WIDTH} X {HEIGHT} X {THICKNESS} MM`, repeated per row `QTY` times. Specs: [EXCEL_LOGIC.md](./EXCEL_LOGIC.md), [CANVAS_LOGIC.md](./CANVAS_LOGIC.md), [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md).

## Current Status (Verified)

| Area | Reality |
| --- | --- |
| Project folder | `vevij_stickers/` scaffolded 2026-12-11 via `npx create-next-app@latest vevij_stickers --js --no-typescript --tailwind --eslint --no-src-dir --no-app --import-alias="@/*" --use-npm`; `npm run build` + `npm run lint` pass |
| Framework | Next.js 16.5.1, React 19.3.1, JavaScript, Pages Router (no `src/`), `@/*` alias |
| Feature libraries | Installed: `firebase` ^13.5.0 (target use: **Auth only**), `xlsx` ^0.18.5, `lucide-react` ^1.90.0; `qrcode` ^1.5.4 also installed from the reference set but **unused** in the text-only target (build-time cleanup) |
| Pages | **Implemented** — `/` landing, `/login` sign-in, `/signup` create account (DEC-018), `/stickers` generator, `/settings` drag editor, `/history`; routes verified by build + production-server smoke |
| Auth | **Implemented (code)** — Firebase email/password; dedicated `/signup` (name/company, DEC-018) + sign-in `/login`; runtime needs `.env.local` (P0-2 TODO, `.env.example` shipped). Runtime sign-up/sign-in untested until env exists |
| Excel upload | **Implemented** — template mapping (incl. `HIGHT` alias), validation, preview; static `example.xlsx` contents verified |
| Sticker canvas | **Implemented (code)** — text-only positioned elements, default BarTender layout, drag editor; canvas render + printer need browser/physical QA |
| Templates | **Implemented (code)** — drag editor; shared storage in Firestore `settings/templates` (DEC-013: creator-only edit/delete, default immutable/fork-on-edit, localStorage imported once, per-user active selection local); runtime needs Firebase project + rules deploy (P0-2) |
| Approval | **Removed by design** (DEC-009) — see tombstone [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) |
| Database | **None by design** (DEC-009) — no Firestore; uploads never stored. See [DATABASE.md](./DATABASE.md) |
| Git | Single repo at workspace root `vevij Stickers/`, remote `origin` = **https://github.com/Rdhobe/Labelpro.git** (DEC-017; full history pushed there 2026-12-13 — old `vevijstickers` repo untouched). **No env files committed** (`.env.example` left untracked on disk per owner instruction) |

Reference project `C:\projects\vevij QR\vevij_qr\` remains useful for login/print patterns only; its approval/Firestore/QR-canvas behaviour is superseded for Stickers (DEC-009/010).

## Documentation Index

### Start Here
- [README.md](./README.md) — how the brain works, reading order, source-of-truth rules.
- [AGENTS.md](./AGENTS.md) — instructions for AI coding agents.
- [MEMORY.md](./MEMORY.md) — concise facts for future sessions.

### Product
- [PRD.md](./PRD.md) — vision, users, requirements, scope.
- [FEATURES.md](./FEATURES.md) — feature registry with verified status.
- [FLOW.md](./FLOW.md) — login/upload/generate/print + settings flows.
- [Project requirements.md](./Project%20requirements.md) — original brief + 2026-12-11 confirmations.

### Logic / Specs
- [LOGIN_LOGIC.md](./LOGIN_LOGIC.md) — Firebase Auth login/register/redirects/logout.
- [EXCEL_LOGIC.md](./EXCEL_LOGIC.md) — default format, customizable header mapping, validation.
- [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) — text sticker canvas (attached BarTender sample), rendering, print.
- [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) — drag-and-drop editor, element model, persistence, static example.xlsx.
- [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) — **superseded tombstone** (no approval).

### Engineering
- [ARCHITECTURE.md](./ARCHITECTURE.md) — scaffold state + target architecture.
- [DECISION.md](./DECISION.md) — decision log (DEC-001…012).
- [RULES.md](./RULES.md) — conventions and prohibitions.
- [SECURITY.md](./SECURITY.md) — auth gate, local-only data, input handling.
- [DESIGN.md](./DESIGN.md) — design tokens/states.
- [DATABASE.md](./DATABASE.md) — Firestore `settings/templates` doc; uploads never stored.
- [API.md](./API.md) — page routes + Firebase Auth calls (no backend/Firestore API).
- [INTEGRATIONS.md](./INTEGRATIONS.md) — Firebase Auth, XLSX, Lucide, TSC printer.
- [TESTCASE.md](./TESTCASE.md) — manual test cases (no automated tests yet).

### Tracking
- [TASKS.md](./TASKS.md) — prioritized backlog.
- [CHANGES_LOG.md](./CHANGES_LOG.md) — verified change history.

## Architectural Principles

1. **Direct generation.** Login → upload → generate → print. No approval gate, no request lifecycle (DEC-009).
2. **Raw uploads/PNGs are never stored; generated batches save privately.** After generation, rows+template snapshot save to the owner's `users/{uid}/sticker_history` (DEC-014, owner-only) for `/history`. Templates are shared in Firestore `settings/templates` (DEC-013) with creator-only edit/delete and an immutable default; only the per-user active-template choice is device-local.
3. **Defaults from attachments, everything customizable.** Default Excel mapping and canvas layout transcribe the owner's samples; Settings override them without code (DEC-010/011).
4. **Text stickers, fixed label size by default.** 100×40mm @203dpi for the TSC TTP-244 Pro; label size is a template setting but changing the physical setup needs printer re-verification.
5. **Validate at the boundary.** Template mapping + numeric validation before any rendering; errors name the field.
6. **No secrets in repo.** Firebase web config in `.env.local` only.

## Important Constraints

- Brain-only edits when instructed — do not touch `vevij_stickers/` unless the task says so.
- Do not reintroduce approval/Firestore/QR-bitmap designs without a new DECISION superseding DEC-009/010.
- Do not copy reference `.env.local`, `node_modules/`, `.next/`, `.git/`, or ERP `firestore.rules`.
- Do not claim a feature implemented in `vevij_stickers/` until it exists there and builds/runs.

## Current Development Priorities

1. **P0** — Firebase Auth setup + login port ([LOGIN_LOGIC.md](./LOGIN_LOGIC.md)).
2. **P0** — Template model + drag-and-drop editor with attachment defaults ([TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md), DEC-012).
3. **P0** — Excel upload with template mapping + preview ([EXCEL_LOGIC.md](./EXCEL_LOGIC.md)).
4. **P0** — Text sticker generation + TSC print ([CANVAS_LOGIC.md](./CANVAS_LOGIC.md)).
5. **P1** — Styling port ([DESIGN.md](./DESIGN.md)); app README.
6. **P2** — Tests ([TESTCASE.md](./TESTCASE.md)), Node/ESLint reconciliation, deployment, unused-`qrcode` cleanup.

See [TASKS.md](./TASKS.md).

## Keeping Knowledge Synchronized

After each meaningful change: update the authoritative doc, log verified changes in [CHANGES_LOG.md](./CHANGES_LOG.md), update [FEATURES.md](./FEATURES.md)/[TASKS.md](./TASKS.md), keep this index accurate.
