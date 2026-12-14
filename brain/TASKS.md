# TASKS — Prioritized Backlog

Status: `TODO` · `DONE` (verified). Revised 2026-12-11 (DEC-009/010/011): no approval/Firestore/QR tasks.

## P0 — Foundations & Core Flow

- [x] **P0-1 Scaffold + deps** — `create-next-app` (vevij_stickers, Pages Router/JS/Tailwind/ESLint); `firebase qrcode xlsx lucide-react` installed; `npm run build` + `npm run lint` pass (2026-12-11; eslint declared ^10 vs installed 9.39.5 → P2-11).
- [ ] **P0-2 Firebase setup (manual, blocks runtime QA)** ? confirm project, enable Email/Password, create Firestore DB, deploy updated `firestore.rules` (templates + `users/{uid}` profile/role/access + flat `history/{id}`), populate `vevij_stickers/.env.local`. **First admin:** after first signup, set that user's `users/{uid}.role` to `"admin"` in Firestore Console (DEC-019).
- [x] **P0-3 Port login** — DONE (code) 2026-12-11: `lib/firebase.js` (Auth + guarded), landing, login/register + toggle, guards, logout. **Updated 2026-12-14 (DEC-018):** `/login` is sign-in only; dedicated `/signup` (name/company → profile) plus landing signup entry points. Runtime sign-up/sign-in test pending Firebase env (P0-2). Spec: [LOGIN_LOGIC.md](./LOGIN_LOGIC.md).
- [x] **P0-4 Template model + drag editor** — DONE (code) 2026-12-11: default elements, left-canvas/right-sidebar drag editor (drop column, move/resize, sliders, actions, layers, sticker size), mapping editor, localStorage + JSON import/export, validation. Interactive browser test pending. Spec: [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md).
- [x] **P0-5 Excel upload + static example** — DONE 2026-12-11: mapping/validation/preview; `public/example.xlsx` generated (default columns + real `707.48…` row), contents verified by script + HTTP 200 download. Spec: [EXCEL_LOGIC.md](./EXCEL_LOGIC.md).
- [x] **P0-6 Text sticker generation + print** — DONE (code) 2026-12-11: positioned-element render, preview grid, progress, print popup. Browser render + physical TSC test pending. Spec: [CANVAS_LOGIC.md](./CANVAS_LOGIC.md).
- [x] **P0-7 Private generation history** — DONE (code) 2026-12-13: batches saved to `users/{uid}/sticker_history` (rows+snapshot, owner-only rules), `/history` list/view/re-generate/print/delete-own. Live two-user test pending Firebase deploy. Spec: DEC-014, [DATABASE.md](./DATABASE.md) §1b.

## P1 — Polish

- [x] **P1-7 Styling port + branding** — DONE 2026-12-11: reference tokens/classes ported to `styles/globals.css`, route loader, routes finalized `/stickers` + `/settings` (DEC-005 accepted as implemented).
- [x] **P1-8 App README** — DONE 2026-12-11: setup/env, Excel format, editor usage, print (replaced scaffold README).

## P2 — Hardening / Cleanup

- [ ] **P2-9 Automated tests** — extract pure helpers (mapping/normalization/formatting), add framework by DECISION, cover TC-XL/TC-TPL logic.
- [x] **P2-10 Unused-dep cleanup** — DONE 2026-12-11: `qrcode` uninstalled; app imports Firebase Auth only (no Firestore). Lint+build re-verified after.
- [ ] **P2-11 Node/ESLint reconciliation** — PARTIAL: npm reconcile during uninstall set declared eslint to `^9.39.0` (matches installed 9.39.5; lint passes) and added `engines.node >=24.12.0` (from firebase 13 metadata) — machine Node is v22.11.0, build still passes with EBADENGINE warnings. Remaining: upgrade dev Node to ≥24.12 (or pin firebase to a Node-22-compatible major by DECISION), add `.nvmrc`.
- [ ] **P2-12 Deployment** — chosen host (e.g. Vercel), env vars set, print popup verified on production origin.
- [ ] **P2-13 (only if requested)** — template sync/history would supersede DEC-009; needs new DECISION first. Default: do not build.

## Open Confirmations (non-blocking unless noted)

- Firebase project choice for Auth (shared vs new) — at P0-2.
- Logo placement/supply in Default Template (DEC-011) — at P0-4/P0-6.
- Exact localStorage keying/import-export UX details — at P0-4.
