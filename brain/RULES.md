# RULES — Development Conventions

Enforceable rules for Vevij Stickers (revised 2026-12-11: no approval/storage, text-only customizable stickers — DEC-009/010/011). Workflow: [AGENTS.md](./AGENTS.md).

## 1. Scope Rules

1. **Brain-only when instructed.** If the owner says don't touch the project folder, edit only `brain/` (this revision was brain-only).
2. **No approval/Firestore/QR-bitmap designs** without a DECISION superseding DEC-009/010. Reference `vevij_qr` behaviour in those areas is history, not spec.
3. **Defaults come from the attachments** (Excel screenshot + BarTender canvas in [EXCEL_LOGIC.md](./EXCEL_LOGIC.md)/[CANVAS_LOGIC.md](./CANVAS_LOGIC.md)); everything else is template customization, not new hardcoded formats.

## 2. Code Rules (for the build phase)

1. JavaScript, React function components, **Pages Router** (`next/router`), no `src/`, no App Router.
2. Firebase init only in `lib/firebase.js` from `NEXT_PUBLIC_FIREBASE_*` env; **Auth exports only** (no Firestore import in target code).
3. Excel parsing only through the template mapping pipeline (normalize headers incl. `HIGHT` alias → map → type/required validation). No hardcoded column positions.
4. Sticker rendering only from template elements (positioned boxes; format placeholders + style + auto-fit; drag-editor is the way elements are created/moved/resized) on the template label size (default 100×40mm @203dpi). No QR rendering.
5. Template logic (`lib/templates.js`) owns default template + localStorage load/save/validate + import/export; generator/canvas code must not read/write localStorage directly.
6. User-facing errors plain-language and field-specific (unmapped field, non-numeric value, popup blocked, etc.).
7. Escape user/template strings interpolated into print HTML; canvas text stays inert.
8. Smallest change satisfying the task; no unrelated refactors or dependency churn. Unused `qrcode` removal is a deliberate, logged build-phase cleanup.

## 3. Data Rules

1. Uploads/stickers are never persisted or transmitted — memory only.
2. Only template settings persist (localStorage + export files the user creates).
3. No secrets in repo or in exported templates; `.env.local` stays gitignored.

## 4. Documentation Rules

1. Update `brain/` in the same change as code (matrix in AGENTS.md §10).
2. Honest statuses: Implemented only for verified `vevij_stickers/` code; otherwise Planned/Reference/Superseded.
3. Record verified changes in CHANGES_LOG with real dates/outputs; never fabricate build/test/printer results.
4. Behaviour changes (flow, formats, geometry, customization) need a DECISION entry first.

## 5. Verification Rules

1. Build phase: `npm run lint` + `npm run build` after changes; report actual output.
2. Browser flows (upload, canvas, print, localStorage templates) need real browser checks per TESTCASE.
3. Print changes need a physical TSC TTP-244 Pro test at 100% scale before DONE.

## 6. Prohibited

- ❌ Reintroducing approval roles/requests, Firestore storage, or QR bitmaps without superseding DECISIONs.
- ❌ Hardcoded Excel column positions or sticker line layouts that bypass templates.
- ❌ Copying reference secrets/`node_modules`/ERP rules; porting reference dead code.
- ❌ Committing `.env.local`, `node_modules/`, `.next/`.
- ❌ Claiming tests/builds/printer checks passed without observed evidence.
- ❌ Editing the project folder during a brain-only task.
