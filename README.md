<p align="center">
  <img src="vevij_stickers/public/logo.png" alt="Labelpro" width="220">
</p>

<h1 align="center">Labelpro</h1>

<p align="center">
  <strong>Excel in. Stickers out.</strong><br>
  Upload a frame-size Excel sheet, design the sticker by dragging fields onto a canvas,
  and print 100×40&nbsp;mm thermal labels — directly, with no approval step and no BarTender manual editing.
</p>

---

## ✨ Features

- 🔐 **Firebase email/password auth** with a dedicated signup page (full name + optional company) gates the generator
- 📊 **Excel upload** (`.xlsx`/`.xls`) with **customizable column mapping** — headers/order can change without code
- 🎛️ **Drag-and-drop template editor** — left sticker canvas + right sidebar (columns, font/size sliders, actions, layers, sticker size); dragging a column onto the canvas adds its element
- 🏷️ **Text sticker generation** — every row × its `QTY`, rendered on canvas with auto-fit text
- 🖨️ **Thermal print** — one sticker per 100×40&nbsp;mm page for TSC printers (TTP-244 Pro tested layout)
- 🕘 **History** — each generated batch saves to Firestore; employees see their own history, admins can review all users' work
- 👤 **Admin & access** — default role is employee; admin (set manually in Firestore) can manage users, enable/disable access, and view work history
- 🔒 **Locked default template** — shared templates via Firestore; only a template's creator can edit/delete it, and edits to the built-in default save as a new template

## 🚀 How it works

```
Signup/Login → (Template Settings) → Upload Excel → Preview → Generate → Print
```

1. **Upload** a frame-size sheet (try the downloadable `example.xlsx`)
2. **Customize** the template — drag Excel columns onto the sticker, restyle, save
3. **Generate & print** — row × QTY stickers, previewed on screen, printed one per label

Sample sticker:

```
WO.NO- 707.48
MAIN DOOR FRAME
1080 X 2345 X 223 MM
KUMAR PROPERTIES
KUMAR PARK RESIDENCY, HADAPSAR PROJECT - BUILDING - B2-A (21 TO 26)
```

## 📊 Excel format (default)

| WO. NO | DESCRIPTION | HIGHT | WIDTH | THICKNESS | PROJECT NAME | FLAT NO | QTY |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 707.48 | MAIN DOOR FRAME | 2345 | 1080 | 223 | KUMAR PROPERTIES |  | 1 |

Download `example.xlsx` from the generator page (`vevij_stickers/public/example.xlsx`). Headers can be remapped anytime in Template Settings.

## 🛠️ Tech stack

- **Next.js 16** (Pages Router) + **React 19** + JavaScript
- **Firebase Auth** (signup/login) · **Cloud Firestore** (simple model: `users/{uid}` profiles/roles/access, flat `history/{id}` work records, shared `settings/templates`)
- **SheetJS (`xlsx`)** for in-browser Excel parsing · **Canvas** for sticker rendering · **Lucide** icons
- Dark-glass, indigo-slate UI with a sidebar app shell and smooth CSS animations

## ▶️ Getting started

```powershell
cd vevij_stickers
npm install
copy .env.example .env.local   # fill Firebase web config (see below)
npm run dev                    # http://localhost:3000
```

**Firebase setup**
1. Create/select a Firebase project; enable **Email/Password** sign-in
2. Create a **Firestore** database
3. Deploy the rules in `vevij_stickers/firestore.rules` (console → Firestore → Rules, or `firebase deploy --only firestore:rules`)
4. Put your web app config into `.env.local` as `NEXT_PUBLIC_FIREBASE_*` values (never commit real env files)

Scripts: `npm run dev` · `npm run build` · `npm run start` · `npm run lint`
Regenerate the sample file: `node scripts/generate-example.mjs`

## 📁 Project structure

```
vevij Stickers/
├── README.md            ← you are here
├── brain/               ← product/architecture/logic documentation (start with BRAIN.md)
└── vevij_stickers/      ← Next.js app
    ├── pages/           ← /, /login, /signup, /stickers (generator), /history, /settings (templates)
    ├── components/      ← AppShell (sidebar layout)
    ├── lib/             ← firebase, profile, templates, templateStore, excel, sticker, history
    ├── public/          ← logo, example.xlsx, favicon
    └── firestore.rules  ← settings/templates + per-user history/profile rules
```

## 📄 Documentation

Full specs (login, Excel mapping, canvas/editor, templates, history, security, decisions) live in **[`brain/`](./brain/BRAIN.md)** — start with `brain/BRAIN.md`.

---

<p align="center">© 2026 Labelpro · Built with Next.js and Firebase</p>
