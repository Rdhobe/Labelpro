# MEMORY — Durable Facts for Future Sessions

Short verified facts only; detail lives in topical docs. Revised 2026-12-11 (DEC-009/010/011).

## Project Identity

- **Labelpro** — login → upload Excel → generate **text** stickers → print (TSC TTP-244 Pro, 100×40mm). Workspace `C:\projects\vevij Stickers\` = `brain/` (docs) + `vevij_stickers/` (Next.js app).
- **No approval, no storage, no QR bitmap** (owner-confirmed 2026-12-11). Reference `vevij_qr` approval/Firestore/QR-canvas behaviour is superseded — see [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) tombstone. Reference still useful for login/print patterns.
- **Customizable via drag-and-drop template editor** (DEC-011/012): left sticker canvas (drag/resize/select elements, drop columns from sidebar to add them — fitting all Excel columns), right sidebar (columns, size sliders, font, actions, layers, sticker size). Default = attached BarTender layout as positioned elements.
- **Signup (DEC-018, 2026-12-14):** dedicated `/signup` route (full name required, company optional, email, password + confirm); `/login` is sign-in only and links to it; landing nav/hero/CTA "Get Started" → `/signup`. Full name → Firebase Auth `displayName`; name+company → owner-only Firestore `users/{uid}` doc via `lib/profile.js` (non-fatal if rules/Firestore unavailable). App shell user chip shows display name, email fallback. Self-registration is open.
- **History (DEC-014, 2026-12-13):** each successful generation saves a private batch to Firestore `users/{uid}/sticker_history/{id}` (normalized rows + template snapshot + counts, serverTimestamp) via `lib/history.js`; `/history` lists only your own (realtime), view/re-generate/print/delete-own. PNGs/raw file never stored — re-render from snapshot. Rules: owner-uid-only on that subcollection. Live isolation test pending deploy.
- **Template storage — where now (DEC-013, 2026-12-12):** shared Firestore doc **`settings/templates`** (`{templates[], version, updatedAt}`) via `lib/templateStore.js`; seeded with locked built-in default on first load, localStorage customs imported once (owned by importer), realtime `onSnapshot` in Generator/Settings. Everyone signed-in can select/use any template; **only creator can edit/delete** theirs (client-enforced; rules = signed-in + shape guard); **default immutable — edits fork into a new owned template on Save**. Per-user active template choice stays in localStorage (`vevij-stickers-active-template-v1`); whole-library localStorage (`vevij-stickers-templates-v1`) is now only fallback/migration source when Firebase is unavailable. **Previously (pre-DEC-013) templates were localStorage-only per browser.** Uploads/stickers still memory-only.
- **Static example:** `public/example.xlsx` (build phase, like reference) with default columns + one real prefilled row (canvas sample `707.48…`, QTY 1) — not generated from the active template.

## Default Formats (attachments)

- **Excel:** `WO. NO | DESCRIPTION | FRAME SIZE(HIGHT, WIDTH) | PROJECT NAME | FLAT NO | QTY` (+ `THICKNESS` required by size line). `HIGHT` spelling is in the real file — alias to height. Mapping is template-driven, column order free.
- **Canvas (BarTender sample):** centered bold lines — `WO.NO- {woNo}` / `{description}` / `{width} X {height} X {thickness} MM` / `{projectName}` / small project sub-line (template text/fields). `FLAT NO` exists in Excel but is not printed by default. Logo (`CONIFER`) seen above label in BarTender — placement TBD.
- Screenshot rows example: `135 | MAIN DOOR FRAME | 2295 | 1150 | KAMDHENU | 501 | 15`.

## Scaffold Facts (verified 2026-12-11)

- `create-next-app` flags: `--js --no-typescript --tailwind --eslint --no-src-dir --no-app --import-alias="@/*" --use-npm`. Next 16.5.1, React 19.3.1, Tailwind 4.3.3.
- Installed: firebase ^13.5.0 (target: Auth only), xlsx ^0.18.5, lucide-react ^1.90.0. `qrcode` uninstalled at implementation (P2-10 done).
- **Implemented 2026-12-11** (code): `lib/firebase.js` (Auth-only, null-safe), `lib/templates.js`, `lib/excel.js`, `lib/sticker.js`; pages `/`, `/login`, `/stickers`, `/settings` (drag editor); `public/example.xlsx` via `scripts/generate-example.mjs`. Verified: lint clean, build passes (routes incl. /login /settings /stickers), prod-server smoke all HTTP 200, example contents + format resolution script-verified. **Not yet verified:** real sign-in (needs `.env.local` Firebase values — P0-2), browser drag interactions, canvas rendering in browser, physical TSC print.
- Quirks: npm reconcile set eslint declared to `^9.39.0` (installed 9.39.5, lint passes) and added `engines.node >=24.12.0` (firebase 13) while machine Node is v22.11.0 — build passes with EBADENGINE warnings; upgrade Node (P2-11). `npm uninstall qrcode` re-audit reported 8 vulnerabilities (7 moderate, 1 high) in transitive deps — review before deploy, don't blindly `audit fix` majors.

## Working Agreements

- **Brain-only when instructed** — the 2026-12-11 architecture revision touched `brain/` only; project folder untouched.
- No feature is "Implemented" until in `vevij_stickers/`, lint+build pass, and CHANGES_LOG records real output. Print changes need physical TSC verification.
- Secrets only in `vevij_stickers/.env.local`; never copy reference env/rules/code wholesale (reference dead code: commented-out QR generator, ~700-entry colour map — neither ports anyway now).

## Open Points

- Firebase project for Auth: shared vs new (low impact, Auth-only) — confirm at P0-2.
- Logo default placement/supply; localStorage keying details; route names (`/stickers`, `/settings` proposed).
- Whether self-register remains fully open or later becomes invite-only (open signup chosen 2026-12-14, DEC-018).
