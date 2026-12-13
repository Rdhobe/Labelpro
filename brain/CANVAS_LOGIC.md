# CANVAS_LOGIC — Drag-Editable Text Sticker Canvas + Print

**Status: Implemented (code) 2026-12-11** (`lib/sticker.js` + editor in `pages/settings.js`; browser/printer QA pending). Confirmed DEC-010 + DEC-012. Default layout = attached BarTender sample; layout editable via **drag-and-drop template editor** (left canvas / right sidebar) detailed in [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md). **Text only — no QR bitmap.**

> Supersedes the earlier line-list canvas spec and the reference `vevij_qr` QR canvas (`generateQRWithText`). Do not port QR logic (DEC-010).

## 1. Attached Canvas Sample (transcription)

BarTender Enterprise, file `[100x40*]`, printer **TSC TTP-244 Pro**. Other workspace text (`CO-72…`, `JINESH SIR`, `JOYVILLE,MANJRI`) = other designs in the same file, not this sticker.

Sticker (white label), centered bold lines:

```
WO.NO- 707.48
MAIN DOOR FRAME
223 X 1080 X 2345 MM
KUMAR PROPERTIES
KUMAR PARK RESIDENCY, HADAPSAR PROJECT - BUILDING - B2-A (21 TO 26)
```

`CONIFER — ART ON A HINGE` logo visible above the label in the workspace → optional logo element in templates (placement TBD, DEC-011).

## 2. Default Template Elements

The default template is the sample above, expressed as positioned elements (full model + editor in [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) §4–5):

| Element | Format | Source |
| --- | --- | --- |
| 1 | `WO.NO- {woNo}` | field `woNo` |
| 2 | `{description}` | field `description` |
| 3 | `{width} X {height} X {thickness} MM` | fields (order confirmed by owner) |
| 4 | `{projectName}` | field `projectName` |
| 5 | fixed sub-line text (sample address/building line) | text element, editable |

Any other Excel column (`flatNo`, `qty`, custom mapped fields…) is added by **dragging its chip from the sidebar Columns list onto the canvas**, creating a field element at the drop point. Elements are then dragged/resized/edited — this is how all columns get fitted onto the sticker.

> Size-line note: the photo reads `223 X 1080 X 2345 MM`; confirmed field order is Width × Height × Thickness. The element `format` string makes order/separators/suffix adjustable in Settings regardless.

## 3. Rendering Logic (target)

```
renderSticker(row, template) → canvas (template.labelW×labelH at 203dpi; default 800×320)
  for each visible element (z-order):
    text = resolveFormat(element.format, row)     // {field} → row values, missing → ""
    box  = mm→px(element.x/y/w/h)                 // 8px per mm at 203dpi
    ctx.font = `${bold?"bold ":""}${fontSize}px ${fontFamily}`
    if element.autoFit: shrink fontSize until measureText(text) fits box width
                         (respect margin; ellipsis only if template allows)
    draw text at box position with element.align (baseline per box)
  logo element (if any) drawn at its box
```

- Generation: for each row, repeat `qty` times; collect PNG dataURLs → preview grid (progress = done/Σqty, failures counted/reported, others still generate).
- Editor preview uses the **same** render function with a sample/current row — what you drag is what prints.
- Suggested filename from key fields, filesystem-safe, e.g. `707.48_MAIN-DOOR-FRAME_1080x2345x223.png` (keep pattern deterministic; exact pattern is a build detail).

## 4. Editor Interactions (spec summary)

Full layout in [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) §2/§6. Canvas side (left): click-to-select, drag-to-move, corner handles to resize, drop-column-to-add, double-click inline text edit (sidebar format field remains source of truth). Sidebar side (right): Columns list, selected-element editor (format, font family, size slider, bold/italic, align, auto-fit, x/y/w/h numerics), Actions (duplicate/delete/layer order/visibility), Layers list, Sticker size settings.

## 5. Print Logic

Reference-proven popup mechanism, re-aimed at template label size:

- Guards: nothing generated → friendly alert; popup blocked → `Unable to open print window. Please allow popups and try again.`
- Popup: `@page { size: <W>mm <H>mm; margin: 0mm; }` from template (default 100×40), one full-page container per sticker `<img>`, `page-break-after: always`, screen-only count + Print button (`.no-print`), auto-print after images load, auto-close on `afterprint`.
- Escape any non-dataURL strings interpolated into popup HTML.

Verify on the physical TSC TTP-244 Pro at 100% scale before DONE (TESTCASE TC-PRINT).
