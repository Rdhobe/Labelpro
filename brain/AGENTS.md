# AGENTS.md — Instructions for AI Coding Agents

Read with [BRAIN.md](./BRAIN.md), [RULES.md](./RULES.md), and the task's logic doc before changing anything. **Scope guard:** if the owner says brain-only (as on 2026-12-11), edit only `brain/` — do not touch `vevij_stickers/`.

## 1. Project Overview

**Vevij Stickers** — signed-in users upload Excel (default format in [EXCEL_LOGIC.md](./EXCEL_LOGIC.md)), generate **text stickers** from a customizable in-app template ([TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md), [CANVAS_LOGIC.md](./CANVAS_LOGIC.md)), and print them on a TSC TTP-244 Pro (100×40mm). **No approval, no Firestore/storage, no QR bitmap** (DEC-009/010/011) — reference `vevij_qr` approval/QR/Firestore behaviour is superseded ([APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) tombstone).

**Current reality (verified 2026-12-11):** `vevij_stickers/` is a `create-next-app` scaffold (Next 16.5.1, React 19.3.1, JS, Pages Router, Tailwind 4, ESLint) with `firebase`/`xlsx`/`lucide-react` installed (`qrcode` installed but unused by target) and **no feature code ported**. Scaffold `npm run build` + `npm run lint` pass (declared eslint ^10 vs installed 9.39.5 — P2-11). No Firebase env/project configured yet; no tests.

## 2. Start-of-Task Protocol

1. Read [BRAIN.md](./BRAIN.md), [MEMORY.md](./MEMORY.md).
2. Read task docs: auth→[LOGIN_LOGIC.md](./LOGIN_LOGIC.md); Excel→[EXCEL_LOGIC.md](./EXCEL_LOGIC.md); canvas/print→[CANVAS_LOGIC.md](./CANVAS_LOGIC.md); customization→[TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md); UI→[DESIGN.md](./DESIGN.md); architecture→[ARCHITECTURE.md](./ARCHITECTURE.md)/[DECISION.md](./DECISION.md).
3. Inspect actual files to touch (and reference `vevij_qr` only for login/print patterns).
4. Confirm/add the task in [TASKS.md](./TASKS.md); record a DECISION before behaviour changes.

## 3. Stack (target)

Next.js 16.5.1 Pages Router · React 19.3.1 · JavaScript (`@/*` alias, no `src/`) · Tailwind 4 available (styling primacy DEC-003) · ESLint · **Firebase Auth only** · XLSX (SheetJS) · Lucide icons · Canvas text rendering · localStorage templates. No Firestore, no backend API, no test framework yet.

## 4. Layout & Boundaries

```
C:\projects\vevij Stickers\
├── brain\                 # Docs only — no app code/secrets here
└── vevij_stickers\        # Next.js app (own git repo)
    ├── pages\             # index, login, stickers (generator), settings (proposed names)
    ├── lib\               # firebase.js (Auth), templates.js, excel.js, sticker.js (build phase)
    ├── styles\globals.css, public\, .env.local (gitignored)
    └── package.json, next.config.mjs, jsconfig.json, eslint.config.mjs
```

- Firebase init only in `lib/firebase.js`; templates only via `lib/templates.js` (localStorage); Excel only via mapping pipeline; rendering only from positioned template elements (drag editor creates/moves/resizes them). Pages orchestrate.
- Keep reference-recognizable names where logic carries over (`handleFileUpload`, print popup flow); update `*_LOGIC.md` if renamed/refactored.

## 5. Rules Summary (full: RULES.md)

- Smallest change; no unrelated refactors/upgrades. Never copy reference secrets/dead code/ERP rules.
- Defaults = attachments; customization belongs in templates, not hardcoded formats.
- Validate Excel/template input at boundaries; escape print-popup interpolation.
- Update brain in the same change; honest statuses; DECISION before behaviour changes.

## 6. Verification

From `vevij_stickers/`: `npm run lint`, `npm run build` — report real output. Browser/printer flows need manual checks per [TESTCASE.md](./TESTCASE.md) (print: physical TSC test). Never claim unrun checks passed.

## 7. Security

Login gate on generator/settings; keys only in `.env.local`; never log credentials; uploads never leave the browser; no Firestore data exists to protect — don't add storage without DEC-009 supersession. Details: [SECURITY.md](./SECURITY.md).

## 8. Docs & Git

Doc-update matrix in previous AGENTS revisions is replaced by: logic change→matching `*_LOGIC.md`; status→FEATURES/TASKS/BRAIN; any meaningful change→CHANGES_LOG (+MEMORY only if durable). Commit only when asked, stage intended files only, never commit `node_modules/`/`.next/`/`.env.local`.

**Repo layout (consolidated 2026-12-12):** ONE git repo at the workspace root `C:\projects\vevij Stickers\` tracking both `brain/` and `vevij_stickers/`. The nested `vevij_stickers/.git` from create-next-app was removed (it only held the scaffold initial commit) — do **not** re-init a repo inside `vevij_stickers/` (embedded-repo gitlinks break clones/GitHub). Root `.gitignore` excludes `node_modules/`, `.next/`, `.env*` (except `.env.example`).

## 9. Definition of Done

Works in `vevij_stickers/` (or brain-only task: docs consistent) · lint+build/manual checks run with real results · security considered · brain updated · no unrelated changes, no secrets, no superseded approval/QR/Firestore designs reintroduced.
