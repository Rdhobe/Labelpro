# DATABASE — Storage Model (Firestore settings/templates; uploads never stored)

**Status: Implemented (code) 2026-12-11, DEC-013; simplified DEC-019 (2026-12-14).** Uploads/stickers are never stored. Data model is intentionally simple: **2 collections + templates**.

## 1. What is NOT stored

- Raw Excel files — never uploaded/stored.
- Generated sticker PNGs — re-rendered on demand from saved rows + template snapshot.
- No request/approval workflow (DEC-009).

## 2. Collections (simple)

### 2a. `users/{uid}` — profile + role + access
One doc per account (created at signup / ensured on first login):

`{uid, name, company, email, role, active, createdAt}`

- `role`: `"employee"` (default) or `"admin"`.
- `active`: `true`/`false` (admin-managed access).
- **First admin:** set manually in Firebase Console (change the user's doc `role` to `"admin"`). No in-app privilege escalation.
- **Name** is also written to Firebase Auth `displayName`; app shell shows `displayName/name || email`.
- Rules: user can read own doc; admin can read all. User can create own doc only as employee+active. User may update own name/company/email but **cannot change own role/active**. Admin may manage role/active/name/company/email. Delete denied.

### 2b. `history/{historyId}` — generation history (flat)
One doc per generation batch (`lib/history.js`), flat top-level (no nested trail):

`{userId, userName, userEmail, createdAt(serverTimestamp), templateId, templateName, templateSnapshot(sanitized), rows(normalized), rowCount, stickerCount, intendedStickers, failures}`

- **Employee:** can read/create/delete only their own history (and only while active).
- **Admin:** can read any user's history and delete any record (for management).
- `/history` shows the signed-in user's own batches. `/admin` lets an admin view a selected user's batches.
- PNGs are not stored; batches re-render from `rows + templateSnapshot`.
- Caveat: very large batches may exceed Firestore's 1MiB doc limit — save failure warns the user but stickers remain usable.

### 2c. `settings/templates` — shared templates (DEC-013)
Unchanged. Single doc `{templates, version, updatedAt}`. See section below / TEMPLATE_LOGIC.

## 3. What IS stored: Firestore `settings/templates` (single doc)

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
