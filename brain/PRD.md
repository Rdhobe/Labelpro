# PRD — Labelpro

**Status:** Revised 2026-12-11 per owner confirmations (DEC-009/010/011): **no approval, no storage, text-only stickers, in-app customizable templates.** Original brief: [Project requirements.md](./Project%20requirements.md).

## 1. Vision

Factory staff upload a frame-size Excel sheet and directly print correct text stickers for door frames — no manual label editing in BarTender, no waiting on approvals. Labelpro replaces the manual BarTender step (attached sample: BarTender 100×40 file, TSC TTP-244 Pro) with an in-app flow, while keeping Excel/canvas formats customizable per project/customer.

Sample sticker (attached canvas):

```
WO.NO- 707.48
MAIN DOOR FRAME
223 X 1080 X 2345 MM
KUMAR PROPERTIES
KUMAR PARK RESIDENCY, HADAPSAR PROJECT - BUILDING - B2-A (21 TO 26)
```

## 2. Users

| User | Goal |
| --- | --- |
| Factory operator (signed in) | Upload Excel, generate stickers from the active template, print them |
| Template editor (same signed-in users; no separate admin role in v1) | Adjust Excel column mapping, canvas lines/styles, label/logo in Settings; share templates via JSON import/export |

Authentication: Firebase **email/password login required** before generating. No roles.

## 3. Functional Requirements

### FR-1 Authentication
Register/sign in via dedicated routes: `/signup` (full name required, optional company, email, password ≥6 + confirm) and `/login` (sign-in only), friendly Firebase error mapping; full name → Auth display name, name/company → owner-only `users/{uid}` profile doc (DEC-018). Signed-in users redirect from landing/login/signup to the generator; logout returns to login. → [LOGIN_LOGIC.md](./LOGIN_LOGIC.md)

### FR-2 Excel Upload with Customizable Mapping
First sheet of `.xlsx/.xls`; headers mapped to canonical fields (`woNo, description, width, height, thickness, projectName, flatNo, qty`) through the active template (defaults incl. `HIGHT`→height, `WO. NO`→woNo). Normalize types, validate required numerics, clear errors naming unmapped/invalid fields, preview normalized rows. **No submit step, nothing stored.** → [EXCEL_LOGIC.md](./EXCEL_LOGIC.md)

### FR-3 Customizable Templates (in-app settings)
Drag-and-drop template editor (left sticker canvas, right sidebar with all Excel columns, size sliders, font/action controls, sticker-size settings): drag a column onto the canvas to add its element, drag/resize/select elements, edit format/font in the sidebar — fitting **all** Excel columns onto the sticker. Default template = attached BarTender layout and is **immutable** (edits save as a new template). Templates are shared in Firestore `settings/templates`: everyone signed-in can select/use any template, only its creator can edit/delete it (DEC-013); JSON import/export also available. A static `example.xlsx` (default columns + one real prefilled row) ships for download. → [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md)

### FR-4 Text Sticker Generation
For each row × `qty`, render a 100×40mm (800×320px @203dpi default) text sticker from the active template's positioned elements (default: `WO.NO- {woNo}` / `{description}` / `{width} X {height} X {thickness} MM` / `{projectName}` / sub-line). Text auto-fits its element box. Preview grid with progress and partial-failure reporting. **No QR bitmap.** → [CANVAS_LOGIC.md](./CANVAS_LOGIC.md)

### FR-5 Thermal Printing
One sticker per 100×40mm page (`@page`, zero margins), popup print window, auto-print after images load, auto-close after printing, on a TSC TTP-244 Pro (or compatible 100×40 roll). → [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) §5

## 4. Non-Functional Requirements

- **Security:** login-gated generator/settings; no server-side data to protect (uploads never leave the browser; templates are device-local); Excel/template text treated as untrusted (validate; escape print-popup HTML).
- **Correctness:** default template reproduces the attached Excel→canvas mapping; label scaled at 100% on the physical printer.
- **Customizability:** changing headers, lines, order, fonts, logo, or label size needs no code change — only Settings.
- **Performance:** all client-side; progress feedback during bulk generation.
- **Responsive:** generator usable on desktop (factory PC primary) and mobile widths.

## 5. Scope

**In scope (v1):** scaffold (done), Firebase Auth login, template settings (localStorage + import/export) with attachment defaults, Excel upload/mapping/preview, text sticker generation, thermal print.

**Out of scope:** approval workflow & admin roles (explicitly removed, DEC-009), Firestore/server storage of uploads, QR/barcode bitmaps (DEC-010), multi-device template sync, email notifications, backend API.

## 6. Success Criteria

- Operator: login → upload default-format Excel → generate → print matches the attached BarTender sticker format, with no manual label edits.
- A new Excel header variant or canvas-line change is handled in Settings alone (TC-TEMPLATE cases pass).
- Invalid files/mappings fail with clear, field-named errors; generation reports partial failures honestly.
- `npm run lint` + `npm run build` pass; TESTCASE manual cases pass including physical TSC print.
