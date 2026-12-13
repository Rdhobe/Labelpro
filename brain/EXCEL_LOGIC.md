# EXCEL_LOGIC — Default Excel Format and Customizable Column Mapping

**Status: Implemented (code) 2026-12-11** (`lib/excel.js`; mechanism adapted from reference upload). Default format from the attached Excel screenshot; mapping via in-app template settings ([TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md)). No approval, no Firestore storage: parsed rows live only in browser memory for the session.

## 1. Default Excel Format (attached screenshot)

First row = headers. `FRAME SIZE` is a merged group header over `HIGHT` and `WIDTH` in the screenshot.

| # | Header (as in file) | Canonical field | Type | Notes |
| --- | --- | --- | --- | --- |
| 1 | `WO. NO` | `woNo` | string | Work-order no. Printed as `WO.NO- <value>` by the default canvas template |
| 2 | `DESCRIPTION` | `description` | string | e.g. `MAIN DOOR FRAME`, `BEDROOM DOOR FRAME` |
| 3 | `HIGHT` (spelling as in screenshot) | `height` | number | `HIGHT` is a height alias — the mapper must accept this misspelling |
| 4 | `WIDTH` | `width` | number | |
| 5 | `THICKNESS` | `thickness` | number | Required by the size line `WIDTH X HEIGHT X THICKNESS` (confirmed 2026-12-11). Not visible in the cropped screenshot columns — include it in template files; its file position is not fixed because mapping is customizable |
| 6 | `PROJECT NAME` | `projectName` | string | e.g. `KAMDHENU` in the screenshot |
| 7 | `FLAT NO` | `flatNo` | string/number → string | Kept as text (values like `501`, `1105`, `1881`). Available as a draggable canvas element; not in the default sticker unless added via the editor |
| 8 | `QTY` | `qty` | number | How many stickers to generate for the row |

Example rows (from screenshot):

| WO. NO | DESCRIPTION | HIGHT | WIDTH | PROJECT NAME | FLAT NO | QTY |
| --- | --- | --- | --- | --- | --- | --- |
| 135 | MAIN DOOR FRAME | 2295 | 1150 | KAMDHENU | 501 | 15 |
| 135 | MAIN DOOR FRAME | 2300 | 1170 | KAMDHENU | 603 | 20 |
| 135 | BEDROOM DOOR FRAME | 2315 | 1165 | KAMDHENU | 2549 | 6 |
| 135 | BEDROOM DOOR FRAME | 2350 | 1160 | KAMDHENU | 528 | 8 |

Because column mapping is customizable (template settings), column **order in the file does not matter** and headers can be renamed — each template maps actual file headers → canonical fields.

## 2. Parsing Pipeline

Same proven mechanism as the reference `vevij_qr` upload (SheetJS in-browser), with template-driven mapping instead of hardcoded columns:

```
file input change ──▶ FileReader.readAsArrayBuffer(file)
  ├─ onprogress ──▶ upload progress % (when computable)
  ├─ onerror ─────▶ upload error shown
  └─ onload:
       1. XLSX.read(new Uint8Array(result), {type:"array"})
       2. first worksheet only → XLSX.utils.sheet_to_json(ws)
       3. empty result → error "Excel file is empty or contains no valid data"
       4. HEADER MAPPING (template): normalize each actual header
          (trim, lowercase, collapse spaces/punctuation: "WO. NO"→"wo no",
           "FLAT NO"→"flat no") and match to template's
          header→field map; built-in aliases include HIGHT→height
       5. REQUIRED-FIELD CHECK: every canonical field the active template
          requires must be mapped (default template requires:
          width, height, thickness, qty numeric; woNo/description/projectName
          strings) → otherwise error listing the missing fields
       6. NORMALIZE rows → {woNo, description, width, height, thickness,
          projectName, flatNo, qty, ...any extra mapped fields}
          - numeric fields: trim-if-string then Number(...)
          - string fields: String(value ?? "").trim()
            (description/projectName case preserved as in file — canvas
             template may uppercase at render time)
       7. VALIDATE: required numeric fields must be finite
          (qty must additionally be a positive integer count)
          → otherwise error, no preview
       8. SUCCESS → rows in memory → preview table → user clicks Generate
```

Normalized row shape (default template):

```ts
{ woNo: string, description: string, width: number, height: number,
  thickness: number, projectName: string, flatNo: string, qty: number }
```

Extra unmapped columns are ignored for the default template but remain available when a custom template maps them to canvas lines.

## 3. Derived Values

- **Stickers per row:** `qty` (each row renders `qty` identical stickers, one canvas/print page each).
- **Total stickers:** `Σ qty` over rows — generation progress denominator.
- **Size line (default template):** `` `${width} X ${height} X ${thickness} MM` `` — order confirmed 2026-12-11 (see [CANVAS_LOGIC.md](./CANVAS_LOGIC.md)). E.g. width 1080, height 2345, thickness 223 → `1080 X 2345 X 223 MM` (attached sample reads `223 X 1080 X 2345 MM` left-to-right in the photo; the confirmed order field-wise is Width × Height × Thickness — the template's line format string makes this fully adjustable).

## 4. No Submit; generation batches saved to private history (DEC-009 + DEC-014)

- There is **no Submit for Approval step** (DEC-009). Validated rows stay in page state until generation; reloading before generating loses the upload.
- **After a successful generation**, the batch (normalized rows + template snapshot + counts) is saved to the signed-in user's private Firestore history `users/{uid}/sticker_history` (DEC-014, owner-only rules) so it can be reopened/reprinted from `/history` — other users cannot see it. The raw Excel file and PNGs are never stored; history re-renders stickers from saved rows+snapshot.
- Preview table shows the normalized rows exactly as they were mapped, so mapping mistakes are visible before generating.

## 5. Edge Cases

- Header spelling variants (`HIGHT`, `WO.NO`, `WO NO`, extra spaces): normalized matching + template remapping is the fix path — show "unmapped required field" errors naming the canonical field.
- Numeric-as-text cells (`"2295"`): coerced. Empty numeric cell → `Number("")===0` is finite — template validation should treat empty required numerics as errors (deliberate hardening vs reference).
- `qty = 0`/negative/non-integer: error for that upload (no silent `|| 1` fallback like the reference generation loop).
- Multi-sheet files: first sheet only (documented limitation).
- **Example file (static, DEC-012):** ship `public/example.xlsx` like the reference project — a static download showing the **default columns** (`WO. NO | DESCRIPTION | HIGHT | WIDTH | THICKNESS | PROJECT NAME | FLAT NO | QTY`) plus **one prefilled real sample row** from the owner's canvas sample (`707.48 | MAIN DOOR FRAME | 2345 | 1080 | 223 | KUMAR PROPERTIES | (blank) | 1`). It is *not* generated from the active template; full contents in [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) §8. (Brain-only now — the file itself is created at build phase.)
