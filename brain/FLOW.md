# FLOW — User Journeys

> **Revised 2026-12-11 (DEC-009):** no approval, no storage. Flow is Login → Upload → Generate → Print. Approval/request flows from the reference app are superseded — see [APPROVAL_LOGIC.md](./APPROVAL_LOGIC.md).

## 1. Authentication Flow

```
Landing (/) ──signed in──▶ Generator (/stickers, DEC-005)
    │ signed out                 ▲ success
    ▼                            │
Login (/login) ──────────────────┘        Logout ──▶ /login
    │  "Create account"
    ▼
Signup (/signup) ──success──▶ /stickers   (name → Auth displayName;
                                          name/company → owner-only users/{uid} doc)
```

- Landing/login/signup bounce signed-in users to the generator; generator requires sign-in.
- Any signed-in account can generate — no roles. → [LOGIN_LOGIC.md](./LOGIN_LOGIC.md)

## 2. Main Flow: Upload → Generate → Print

```
Sign in
  │
  ▼
(Template Settings, optional) adjust Excel mapping / canvas lines / label ──▶ saved to localStorage
  │
  ▼
Upload .xlsx
  ├─ parse/mapping error ──▶ error shown (empty file / unmapped required field / non-numeric) ──▶ fix file or mapping, re-upload
  └─ ok ──▶ preview table (normalized rows as mapped)
               │
               ▼
Generate ──▶ per row × QTY text stickers on canvas (progress) ──▶ preview grid
               │
               ▼
Print ──▶ popup (one 100×40mm page per sticker) ──▶ auto-print dialog ──▶ TSC TTP-244 Pro ──▶ popup auto-closes
```

Nothing is submitted for approval. After generation succeeds, the batch (rows + template snapshot) saves to your **private history** (`users/{you}/sticker_history`, DEC-014) — reopen/reprint anytime from `/history`; other users cannot see it. Before generating, closing/refreshing loses the upload. → [EXCEL_LOGIC.md](./EXCEL_LOGIC.md), [CANVAS_LOGIC.md](./CANVAS_LOGIC.md), [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md)

## 3. Data Flow

```
.xlsx ──FileReader──▶ XLSX.read (first sheet) ──▶ template header mapping
  ──▶ normalized rows {woNo, description, width, height, thickness,
                      projectName, flatNo, qty, ...}
  ──▶ preview + generator (memory only)
  ──▶ template elements per row × qty ──▶ canvas PNGs (800×320 default)
  ──▶ preview grid ──▶ print popup (@page 100×40mm) ──▶ printer
```

## 4. State (in-memory page state)

Upload/generation states (reference names adapted): `excelData` (normalized rows), `uploadProgress`, `uploadError`, `isGenerating`, `generationProgress`, `generationError`, `generatedStickers[]` (dataURLs + line values). No `submissionStatus`, no request states — those existed only in the superseded approval design.

## 5. Settings Flow

```
Settings page ──▶ pick/create template
  ├─ Excel mapping editor (headers → fields)
  └─ Left canvas + right sidebar: drag columns from sidebar onto sticker,
     drag/resize elements, edit format/font/size, sticker size
  ──▶ live preview from a sample row ──▶ Save (validated) ──▶ Firestore settings/templates
      (own template: overwrite · default/others': fork as new owned template)
  ──▶ Export/Import JSON · Download static example.xlsx
Other users: select any shared template in Generator/Settings and generate with it (edit/delete only if creator).
First sign-in: existing localStorage templates import into Firestore once; active-template choice stays per-device.
```

Generator always uses the active template; changing it re-renders previews on next generate.
