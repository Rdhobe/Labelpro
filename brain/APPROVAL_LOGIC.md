# APPROVAL_LOGIC — SUPERSEDED (No Approval in Vevij Stickers)

> **Superseded 2026-12-11 by DEC-009.** Approval is **not required** in Vevij Stickers. The current flow is:
>
> **Login → Upload Excel → Generate text stickers → Print** — direct, with no submit-for-approval step and **no Firestore storage** of uploads/requests.
>
> Specs: [EXCEL_LOGIC.md](./EXCEL_LOGIC.md) · [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) · [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) · [FLOW.md](./FLOW.md)

## What was removed and why

The first brain draft (2026-12-11, earlier same day) ported the reference `vevij_qr` dual-approval workflow (factory + designer admins approving `qr_requests` docs in Firestore before generation). The project owner then confirmed: *"architecture is not approval required"* and chose **direct generate, no storage**. Accordingly, none of the following are part of Stickers:

- `qr_requests` / `sticker_requests` Firestore collections, submit-for-approval, request lists/history
- `factory_admin` / `designer_admin` / `super_admin` roles, `app_config/roles`, `getUserRole`, admin dashboards, `sessionStorage.adminUser`
- Firestore security rules for requests/config (Firebase Auth login remains — see [LOGIN_LOGIC.md](./LOGIN_LOGIC.md) and [SECURITY.md](./SECURITY.md))

## Historical note (reference only)

For traceability: the reference implementation in `C:\projects\vevij QR\vevij_qr\pages\qr.js` does implement dual approval (`submitForApproval`, `handleApproval`, `app_config/roles`, realtime listeners) documented in [DECISION.md](./DECISION.md) DEC-002. That behaviour was intentionally **not** carried into Stickers. Keep this stub so old links/notes resolve to the reason, not to a stale spec. Do not rebuild approval surfaces without a new DECISION superseding DEC-009.
