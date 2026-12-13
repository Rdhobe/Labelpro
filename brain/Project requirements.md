# Project Requirements — Vevij Stickers (Original Brief + Confirmations)

## Original Brief (2026-12-11, as received)

- Create a new project **just like the existing QR code project** (`C:\projects\vevij QR\vevij_qr`).
- Core features: **Login · Upload the Excel · Generate QR stickers**.
- Project name: **Vevij Stickers**.
- Layout: a `brain/` folder + a project folder created with the Next.js scaffolding command (`npx create-next-app … vevij_stickers`).
- Initially "not starting building project yet" — folders first; scaffolding then explicitly requested.

## Owner Confirmations / Corrections (2026-12-11, later same day — supersede where conflicting)

Asked by the agent, answered by the owner:

| Question | Owner answer | Effect |
| --- | --- | --- |
| QR on the attached canvas? | **Text only, no QR** | DEC-010 — stickers are text lines; no QR bitmap/payload |
| Size line mapping (photo shows 3 numbers; Excel screenshot shows HIGHT/WIDTH only) | **Width × Height × Thickness** | Default canvas line 3 = `{width} X {height} X {thickness} MM`; THICKNESS is a default-format column |
| "Canvas and Excel can be customizable" — level? | **In-app template settings** | DEC-011 — Settings UI for Excel mapping + canvas lines/fonts/logo; defaults from attachments |
| Approval/flow/storage? | **Direct generate, no storage** | DEC-009 — Login → Upload → Generate → Print; no approval, no Firestore |

Owner corrections accompanying the answers:

- *"Architecture is not approval required"* → approval/admin/request design removed ([APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) tombstone; [ARCHITECTURE.md](./ARCHITECTURE.md) rewritten).
- *"Canvas is attached and excel default format is attached"* → the BarTender photo and Excel screenshot (transcribed in [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) §1 and [EXCEL_LOGIC.md](./EXCEL_LOGIC.md) §1) are the default-format sources.
- *"Do not make any changes in project folder only update the brain folder"* → the 2026-12-11 architecture revision touched `brain/` only.

## Current Interpretation

Login (Firebase email/password) → optional template settings → upload default-format Excel (template-mapped) → preview → generate text stickers per template → thermal print. Defaults customizable entirely in-app. See [PRD.md](./PRD.md).

## Out of Scope

Approval workflows, server storage/history, QR/barcode bitmaps, backend services, multi-device template sync — unless a future DECISION supersedes DEC-009/010/011.
