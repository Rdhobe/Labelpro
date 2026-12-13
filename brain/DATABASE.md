# DATABASE — Storage Model (Firestore settings/templates; uploads never stored)

**Status: Implemented (code) 2026-12-11, DEC-013.** Uploads/stickers are still never stored (DEC-009); **templates** moved from browser localStorage to a shared Firestore doc.

## 1. What is NOT stored

- Raw Excel files — never uploaded/stored.
- Generated sticker PNGs — re-rendered on demand from saved rows + template snapshot.
- Users/requests/approvals — no request lifecycle, no approval (DEC-009). Reference `qr_requests`/`app_config` remain superseded.

## 1b. Per-user generation history (DEC-014, 2026-12-13)

`users/{userId}/sticker_history/{historyId}` — one doc per generation batch, written by `lib/history.js` after a successful generate:

`{userId, userEmail, createdAt(serverTimestamp), templateId, templateName, templateSnapshot(sanitized full template), rows(normalized), rowCount, stickerCount, intendedStickers, failures}`

Rules (`firestore.rules`): `allow read,create,update,delete if request.auth.uid == userId` on that subcollection — **other users cannot see/read it** (path-scoped by uid, not a filter). `/history` subscribes with `orderBy(createdAt desc)` scoped to the signed-in user's own subcollection, supports view-rows, re-generate+print from snapshot, and owner delete. Caveat: very large batches may exceed Firestore's 1MiB doc limit — save failure warns the user but stickers remain usable (no chunking in v1).

## 2. What IS stored: Firestore `settings/templates` (single doc)

Path: collection `settings`, document `templates` → `{ templates: Template[], version: 1, updatedAt: ISO }` (`lib/templateStore.js`).

| Aspect | Rule |
| --- | --- |
| Seed | First load creates the doc with the built-in Default Template (`isDefault:true`, owner null); any pre-Firestore localStorage custom templates import once, owned by the importer (migration flag in localStorage) |
| Read/use | Any signed-in user can list/select/use any template to generate |
| Edit/delete | Only the template's creator (`ownerId === uid`); enforced in app code (single aggregate doc — rules can't express per-element ownership; see [SECURITY.md](./SECURITY.md)) |
| Default template | Immutable: never overwritten/deleted by the app; edits fork into a new owned template on Save |
| Active selection | Per-user, device-local (`vevij-stickers-active-template-v1` in localStorage) — not shared |
| Fallback | Firebase unconfigured/unreachable → previous localStorage templates (`vevij-stickers-templates-v1`) |

Template shape: `{id, name, isDefault, ownerId, ownerEmail, label:{widthMm,heightMm,marginMm}, mapping:{field:{header,required,type}}, elements:[{id,type,field,format,x,y,w,h,fontFamily,fontSize,bold,italic,align,autoFit,visible}]}` — see [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md).

**Deployment:** create the Firestore database and deploy `firestore.rules` (project root; console paste or `firebase deploy --only firestore:rules`). Until then the app falls back to localStorage (TASKS P0-2).

## 3. Data Shapes (in-memory)

Excel row (default template): `{woNo, description, width, height, thickness, projectName, flatNo, qty}` — see [EXCEL_LOGIC.md](./EXCEL_LOGIC.md). Template line: `{id, format, fontSize, bold, align, autoFit, maxLines}` — see [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) §3.

## 4. Consequences

- Nothing to back up/migrate for uploads; losing localStorage loses only custom templates (recreatable/importable).
- Privacy surface is minimal: factory Excel data never leaves the operator's browser.
- If a future requirement needs history/sync, it must arrive as a DECISION superseding DEC-009 with its own schema/rules design.
