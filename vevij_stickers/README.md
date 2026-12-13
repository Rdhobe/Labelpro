# Vevij Stickers

Login → upload Excel → generate text stickers → print on a TSC thermal printer (100×40mm default).
Excel columns and the sticker canvas are customizable in-app with a drag-and-drop template editor.
Each generated batch is saved to that user's private history in Firestore (`users/{uid}/sticker_history`) — rows + template snapshot, re-rendered on demand; other users cannot see it. Templates are shared via Firestore (`settings/templates`), with the built-in default locked.

## Setup

1. Install dependencies: `npm install`
2. Configure Firebase (Auth + templates):
   - Create/select a Firebase project, enable **Email/Password** sign-in, and create a Firestore database.
   - Deploy `firestore.rules` (Firebase console → Firestore → Rules → paste, or `firebase deploy --only firestore:rules`): it allows signed-in users to use the shared `settings/templates` doc.
   - Copy `.env.example` to `.env.local` and fill the `NEXT_PUBLIC_FIREBASE_*` values.
3. Run: `npm run dev` → http://localhost:3000

Scripts: `npm run dev` · `npm run build` · `npm run start` · `npm run lint`

Regenerate the static sample file (optional): `node scripts/generate-example.mjs`

## Excel Format (default)

First sheet, header row. Column order/names can be remapped in Template Settings.

| WO. NO | DESCRIPTION | HIGHT | WIDTH | THICKNESS | PROJECT NAME | FLAT NO | QTY |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 707.48 | MAIN DOOR FRAME | 2345 | 1080 | 223 | KUMAR PROPERTIES | | 1 |

Download `example.xlsx` from the generator page (served from `public/`).

## Template Settings (drag editor)

- **Left:** sticker canvas — drag elements to move, corner handle to resize, drop a sidebar column to add it.
- **Right sidebar:** all Excel columns (draggable), selected-element editor (format with `{field}` placeholders, font, size slider, bold/italic, alignment, auto-fit, x/y/w/h), Actions (duplicate/delete/layer order), Layers, Sticker size.
- Templates are stored in Firestore (**`settings/templates`** doc) and shared: any signed-in user can select/use any template to generate stickers; only a template's creator can edit or delete it. The built-in **Default Template cannot be changed** — editing it and pressing Save stores your version as a new template owned by you. Your currently selected template is remembered on this device; Export/Import JSON also shares templates.
- On first sign-in, any templates previously saved in this browser (localStorage) are imported into Firestore once.

## Print

Generate stickers, then Print. One sticker per label page (default 100×40mm) in a popup window that auto-opens the print dialog — allow popups, print at 100% scale with margins off.

Full specs/decisions live in `../brain/` (workspace root).
