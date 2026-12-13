# Brain Documentation Guide — Vevij Stickers

The `brain/` directory is the knowledge base and operating manual for **Vevij Stickers** (login → upload Excel → generate text stickers → print; customizable templates; no approval, no storage).

## What This Directory Is / Is Not

- **Is:** linked spec + decision history; separates Implemented (scaffold) from Planned; durable memory for facts, tasks, tests, limitations.
- **Is not:** a replacement for source code (code/config are authoritative); a place for secrets (`vevij_stickers/.env.local` only); a record of guesses.

## Files and Roles

| File | Purpose |
| --- | --- |
| [BRAIN.md](./BRAIN.md) | Central index, status snapshot, priorities |
| [AGENTS.md](./AGENTS.md) | Instructions for AI coding agents |
| [PRD.md](./PRD.md) | Vision, users, requirements, scope |
| [Project requirements.md](./Project%20requirements.md) | Original brief + 2026-12-11 confirmations |
| [FEATURES.md](./FEATURES.md) | Feature registry with verified status |
| [FLOW.md](./FLOW.md) | Login/upload/generate/print + settings flows |
| [LOGIN_LOGIC.md](./LOGIN_LOGIC.md) | Firebase Auth login/register/redirects/logout |
| [EXCEL_LOGIC.md](./EXCEL_LOGIC.md) | Default Excel format, template header mapping, validation |
| [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) | Text sticker canvas (attached BarTender sample), rendering, print |
| [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) | Drag-and-drop editor, element model, Firestore `settings/templates` persistence (creator-only edit, locked default), static example.xlsx |
| [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md) | **Superseded tombstone** — approval removed (DEC-009) |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Scaffold state + target architecture |
| [DECISION.md](./DECISION.md) | Decision log (DEC-001…011) |
| [RULES.md](./RULES.md) | Enforceable conventions/prohibitions |
| [SECURITY.md](./SECURITY.md) | Auth gate, local-only data, input handling |
| [DESIGN.md](./DESIGN.md) | UI tokens/states, sticker default look |
| [DATABASE.md](./DATABASE.md) | No-database design; localStorage templates |
| [API.md](./API.md) | Page routes + Firebase Auth calls (no backend/Firestore) |
| [INTEGRATIONS.md](./INTEGRATIONS.md) | Firebase Auth, XLSX, Lucide, TSC printer |
| [TESTCASE.md](./TESTCASE.md) | Manual test cases (no automated tests yet) |
| [TASKS.md](./TASKS.md) | Prioritized backlog |
| [CHANGES_LOG.md](./CHANGES_LOG.md) | Verified change history |
| [MEMORY.md](./MEMORY.md) | Concise durable facts |

## Reading Order

New developer: BRAIN → PRD → ARCHITECTURE → FEATURES → TASKS → RULES/AGENTS.
AI agent: BRAIN → AGENTS → MEMORY → task's `*_LOGIC.md` → actual source files.

## Source-of-Truth Rules

1. Source code/configuration in `vevij_stickers/` — current behaviour.
2. `*_LOGIC.md` specs (target) + owner attachments transcribed in EXCEL/CANVAS logic.
3. Automated tests (none yet).
4. PRD / Project requirements — requested behaviour, not implementation evidence.
5. DECISION (why) → TASKS (remaining) → CHANGES_LOG (history) → BRAIN (index only).

Reference app `vevij_qr` is a pattern source for login/print mechanics only; where it conflicts with DEC-009/010/011, the decisions win.

## Status Vocabulary

**Implemented** (verified in `vevij_stickers/`) · **Planned** (spec'd, not built) · **Superseded** (kept as tombstone/history) · **Proposed/TBD** (needs confirmation).

## Maintenance

Update brain in the same change as code for flow/format/template/integration/security/UI changes; log verified work in CHANGES_LOG; keep FEATURES/TASKS statuses consistent; MEMORY only for short durable facts. Internal links are relative (`./LOGIN_LOGIC.md`).

## Locations

- Brain: `C:\projects\vevij Stickers\brain\`
- App: `C:\projects\vevij Stickers\vevij_stickers\`
- Reference (read-only patterns): `C:\projects\vevij QR\vevij_qr\`
