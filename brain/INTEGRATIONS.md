# INTEGRATIONS — External Services and SDKs

**Status:** Revised 2026-12-11 (DEC-009/010). Verified installed in `vevij_stickers/` 2026-12-11; scaffold build+lint pass.

## 1. Implemented in Scaffold (verified)

| Integration | Version | Role |
| --- | --- | --- |
| Next.js | 16.5.1 | Framework (Pages Router) |
| React / React DOM | 19.3.1 | UI runtime |
| Tailwind CSS | 4.3.3 (+ `@tailwindcss/turbopack`) | Styling (scaffold; primacy per DEC-003) |
| ESLint + eslint-config-next | ^9.39.0 declared (reconciled by npm during qrcode uninstall) / 16.5.1 | Lint passes. Note: `package.json` now carries `engines.node >=24.12.0` (firebase 13 metadata) while dev machine Node is v22.11.0 — build passes with EBADENGINE warnings; upgrade Node per P2-11 |

## 2. Feature Libraries (installed)

| Library | Installed | Target use |
| --- | --- | --- |
| `firebase` | ^13.5.0 | **Auth only** (email/password). Firestore is not used in the target design (DEC-009) |
| `xlsx` (SheetJS) | ^0.18.5 | Excel `.xlsx/.xls` parsing in-browser with template mapping |
| `lucide-react` | ^1.90.0 | Icons |
| `qrcode` | — (removed 2026-12-11) | Was installed from the reference set; **uninstalled** at implementation (text-only target, DEC-010). Regenerate example via `scripts/generate-example.mjs` (uses `xlsx` only) |

> firebase/lucide resolved newer majors than the reference (12.x/0.544). APIs used (`firebase/auth`, named lucide exports) are stable surfaces — verify at port time.

## 3. Services / Hardware

| Service | Setup | Notes |
| --- | --- | --- |
| Firebase Auth | Project (shared-vs-new TBD, DEC-002 residue) with Email/Password enabled | Web config → `NEXT_PUBLIC_FIREBASE_*` in `.env.local`. No Firestore database needed |
| TSC TTP-244 Pro + 100×40mm rolls | Physical printer (per BarTender sample) | Browser print at 100%, `@page 100mm 40mm`; label size customizable in template settings |
| BarTender | **Reference only** — the attached canvas is the design source being replaced in-app; BarTender the product is not integrated | Transcribed in [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) §1 |
| Google Fonts (Inter) | `@import` in reference `globals.css` | Runtime font with system fallbacks |

## 4. Not Integrated (by design)

- Firestore/Storage, backend APIs, email notifications, analytics, CI, test framework — none in v1 (DEC-009). Add only via DECISION.
