# TEMPLATE_LOGIC — In-App Template Settings + Drag-and-Drop Canvas Editor

**Status: Implemented (code) 2026-12-11** (`lib/templates.js` + `lib/templateStore.js` + `pages/settings.js`; browser/Firestore QA pending env). Confirmed DEC-011 + DEC-012 + DEC-013. Default template from the attached BarTender canvas + Excel screenshot ([CANVAS_LOGIC.md](./CANVAS_LOGIC.md), [EXCEL_LOGIC.md](./EXCEL_LOGIC.md)). Templates are the *only* persisted customization — uploads/stickers are never stored (DEC-009). Storage: Firestore `settings/templates` doc (DEC-013); localStorage holds only the per-user active-template choice (+ fallback/import source).

## 1. Concept

A **template** binds:

```
Template
 ├─ Excel mapping    actual file headers → canonical fields (+ required/type rules)
 ├─ Canvas elements  positioned text/logo elements (draggable on sticker canvas)
 └─ Label settings   size (default 100×40mm), margins, logo defaults
```

The editor's job: **fit all Excel columns onto the sticker** by dragging column elements onto the canvas and arranging them. It ships with the **Default Template below** (the attached BarTender layout). Users create/edit templates in a Settings UI — no code change, no redeploy.

## 2. Editor Layout (owner's vision, optimized)

```
┌───────────────────────────────┬──────────────────────────────┐
│ LEFT: Sticker canvas          │ RIGHT: Sidebar               │
│ - sticker at label size       │ - Columns list (draggable)   │
│   (100×40mm default, zoom to  │ - Selected element editor    │
│   fit, ruler/grid guides)     │   (format/text, font, size   │
│ - click element → select      │    slider, bold, align...)   │
│ - drag element → move         │ - Actions (duplicate,        │
│ - drag handles → resize       │   delete, layer order...)    │
│ - drop column → new element   │ - Layers list (all elements) │
│ - live preview while editing  │ - Sticker size (W×H mm)      │
└───────────────────────────────┴──────────────────────────────┘
```

Optimizations to include (keep it simple — owner asked for *simple* drag):

- Element selection outline + corner resize handles; position/size readouts (mm) in the sidebar while dragging.
- Snap to label center/guides and clamp elements inside the label (proposed; prevents off-label elements).
- Double-click an element to edit its text inline; sidebar format field is the source of truth.
- `Delete` key removes the selected element; duplicate button in Actions.
- Changes preview live; **Save** persists the working template to localStorage (explicit Save button — avoid half-saved autosave states).

## 3. Excel Mapping Settings (unchanged core)

Per canonical field, the expected Excel header (normalized matching, aliases):

| Canonical field | Default expected header | Aliases |
| --- | --- | --- |
| `woNo` | `WO. NO` | `WO.NO`, `WO NO` |
| `description` | `DESCRIPTION` | |
| `height` | `HIGHT` | `HEIGHT` |
| `width` | `WIDTH` | |
| `thickness` | `THICKNESS` | |
| `projectName` | `PROJECT NAME` | |
| `flatNo` | `FLAT NO` | |
| `qty` | `QTY` | |

Plus per-field **required** + **type** (number/string) rules. Extra file columns can be mapped to custom fields and then dragged onto the canvas like built-in ones. Details: [EXCEL_LOGIC.md](./EXCEL_LOGIC.md).

## 4. Canvas Element Model

The ordered "lines" model is replaced by **positioned elements**, each rendered independently (see [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) §3):

```text
CanvasElement {
  id: string,
  type: "field" | "text" | "logo",
  field?: string,          // canonical/custom field for type=field
  format: string,          // literal text + {field} placeholders,
                           // e.g. "WO.NO- {woNo}", "{width} X {height} X {thickness} MM"
  x, y: number,            // position in mm from label top-left (template units)
  w, h: number,            // element box in mm (resize handles edit these)
  fontFamily: string,      // default Arial/sans
  fontSize: number,        // px at 203dpi render scale (sidebar slider)
  bold: boolean, italic?: boolean,
  align: "left"|"center"|"right",
  autoFit: boolean,        // shrink text to box/label width (default true for defaults)
  visible: boolean         // layers eye toggle
}
```

- **Drag a column from the sidebar onto the canvas** → creates a `field` element at the drop point with `format = "{field}"`, selected immediately for editing (prefix/format/font in sidebar).
- **Drag an existing element** → moves it (`x/y`); **resize handles** adjust `w/h`; sidebar size slider adjusts `fontSize` (rendered text auto-fits the box when `autoFit` is on).
- Text elements (`type:"text"`) hold fixed copy (e.g. default sub-line, customer header) edited in the sidebar/inline.
- Logo element (`type:"logo"`) holds the optional logo (placement TBD per DEC-011 residue); image supply in-app is a build detail (file upload → local object URL/data, stored with template in localStorage-sized limits — confirm at build).

## 5. Default Template (the attached layout)

Elements approximating the BarTender sample (positions are starting bands — user tunes by dragging; exact mm coords are set when the editor is built against the sample proportions):

| # | Element | Format | Style intent | Approx. position |
| --- | --- | --- | --- | --- |
| 1 | field `woNo` | `WO.NO- {woNo}` | Large bold, centered | Top band |
| 2 | field `description` | `{description}` | Large bold, centered | Upper-middle |
| 3 | field combo (size) | `{width} X {height} X {thickness} MM` | Large bold, centered | Middle |
| 4 | field `projectName` | `{projectName}` | Large bold, centered | Lower-middle |
| 5 | text (sub-line) | `KUMAR PARK RESIDENCY, HADAPSAR PROJECT - BUILDING - B2-A (21 TO 26)` | Small/condensed, centered | Bottom band |

Not in the default sticker (add by dragging from Columns when needed): `flatNo`, individual `width`/`height`/`thickness` elements, `qty`, any extra mapped columns. This is how "fit all the columns" is achieved — every Excel column is available in the sidebar; the default shows the BarTender arrangement.

## 6. Sidebar Sections (right panel)

| Section | Contents |
| --- | --- |
| **Columns** | Every mapped field (built-in + custom) as a draggable chip/row: name + source header. Drag onto canvas to add; click a column to preview its sample value |
| **Selected element** | Format/text field, font family select, **size slider** (font size), bold/italic toggles, alignment buttons, auto-fit toggle, position (x/y) + box (w/h) numeric inputs |
| **Actions** | Duplicate, Delete, Bring to front / Send to back, Toggle visible (eye) |
| **Layers** | All elements top-to-bottom (syncs with canvas selection), visibility toggles, click to select |
| **Sticker size** | Label width/height mm inputs (default 100×40), margin setting; changing size rescales the canvas and `@page` |

## 7. Persistence — Firestore `settings/templates` (DEC-013)

**Before DEC-013 templates lived only in browser localStorage** (`vevij-stickers-templates-v1`, per-device). Now:

- **Shared library doc:** Firestore `settings/templates` = `{templates: [...], version: 1, updatedAt}` via `lib/templateStore.js` (`fetchAndMigrateTemplates`, `subscribeTemplates`, `saveTemplates`). Seeded on first load with the built-in Default Template; **localStorage custom templates import once** (owned by the importing user; migration flag `vevij-stickers-templates-migrated-v1`). If Firebase is unconfigured/unreachable, the app falls back to localStorage templates (source shown in Settings).
- **Ownership:** every template carries `ownerId/ownerEmail`. Any signed-in user can **select/use** any template to generate. **Only the creator can edit (overwrite) or delete** their custom template — enforced in the editor UI (`isEditableBy` in `lib/templates.js`); non-owners see a lock banner and their Save forks a new owned copy instead.
- **Default template is immutable:** `isDefault:true`, owner null, never written back by the app. Editing it (or anyone else's template) in the editor works on a copy; **Save stores it as a new template owned by the saver** (name suffixed "copy" if unchanged). Delete is disabled for non-owned/default.
- **Per-user active selection** stays device-local (`vevij-stickers-active-template-v1`): choosing a template in Generator/Settings changes only your choice, not everyone's.
- **Export/Import JSON** remains available in Settings (imported templates become owned by the importer).
- Corrupt Firestore/local data falls back to the built-in Default Template.

## 8. Example Excel File (static, DEC-012)

Like the reference project (`public/example.xlsx`), Stickers ships a **static** `example.xlsx` — not generated from the active template:

- **Location (build phase):** `vevij_stickers/public/example.xlsx`, served at `/example.xlsx`, linked as "Download example Excel" on the generator (and Settings if space allows).
- **Contents:** header row = default columns `WO. NO | DESCRIPTION | HIGHT | WIDTH | THICKNESS | PROJECT NAME | FLAT NO | QTY`, plus **one prefilled real sample row** from the owner's attachments:

| WO. NO | DESCRIPTION | HIGHT | WIDTH | THICKNESS | PROJECT NAME | FLAT NO | QTY |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 707.48 | MAIN DOOR FRAME | 2345 | 1080 | 223 | KUMAR PROPERTIES | (blank — none in sample) | 1 |

Values are the canvas-sample sticker's (WO/Description/Project from the BarTender label; Width/Height/Thickness from its size line). `QTY=1` so the example generates exactly one sticker in a smoke test; `FLAT NO` blank because the sample has none (the Excel screenshot's own rows, e.g. `135 | MAIN DOOR FRAME | 2295 | 1150 | KAMDHENU | 501 | 15`, remain the reference for bulk shapes).
- If a user remaps columns, the static example still shows the **default** format — its purpose is teaching the default, not mirroring the active template.

## 9. Worked Examples

- **Fit FLAT NO:** drag `flatNo` column onto canvas, place it (e.g. under project line), set format `FLAT-{flatNo}` in sidebar, Save.
- **New customer headers:** remap `HEIGHT`/`WO NO` in mapping editor; upload works immediately.
- **Restyle:** select size element, increase slider, turn autoFit off, drag-resize its box wider.
