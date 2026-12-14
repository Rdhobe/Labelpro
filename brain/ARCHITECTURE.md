# ARCHITECTURE — Labelpro

> **Revised 2026-12-11 (DEC-009/010/011):** no approval, no request storage, text-only stickers, customizable templates. This file supersedes the earlier approval/Firestore/QR architecture for Stickers. The reference `vevij_qr` had approval + Firestore + QR canvas — intentionally **not** carried over.

## 1. Current State (Verified 2026-12-11)

`vevij_stickers/` is a **fresh `create-next-app` scaffold** — no feature code ported yet:

```
vevij_stickers/
├── pages/            # Scaffold default pages — Pages Router, no src/, no app/
├── styles/           # Scaffold global styles (Tailwind 4 entry)
├── public/           # Scaffold assets
├── package.json      # next 16.5.1, react 19.3.1 + firebase/qrcode/xlsx/lucide-react installed
├── next.config.mjs  jsconfig.json (@/* → ./*)  eslint.config.mjs  postcss.config.mjs
└── .git/             # Initialized by create-next-app
```

Created with `npx create-next-app@latest vevij_stickers --js --no-typescript --tailwind --eslint --no-src-dir --no-app --import-alias="@/*" --use-npm`. Scaffold `npm run build` + `npm run lint` pass. (Brain-only changes after this point per owner instruction; `qrcode`/`firebase/firestore` in the installed tree are now unused by the target design — cleanup at build time.)

## 2. Target Architecture

Client-only Next.js + Firebase **Auth + Firestore templates doc** (`settings/templates`, DEC-013). No backend API, **no approval workflow**, uploads never stored:

```
┌──────────────────────── Browser (all logic) ────────────────────────┐
│  pages/index.js       landing + auth redirect                       │
│  pages/login.js       email/password sign-in (DEC-018)              │
│  pages/signup.js      create account: name/company + email/password │
│  pages/stickers.js*   generator: upload Excel → preview →           │
│                       generate text stickers → print  (*DEC-005)    │
│  pages/settings.js*   template settings UI (Excel mapping +         │
│                       canvas lines + label/logo)  (*route TBD)      │
│  pages/_app.js        globals.css + route-change loader             │
│  lib/firebase.js      initializeApp (env), auth + db exports        │
│  lib/profile.js       signup name/company → users/{uid} (DEC-018) │
│  lib/templates.js     default template + localStorage templates     │
│  lib/excel.js         XLSX parse with template column mapping       │
│  lib/sticker.js       text canvas render (positioned elements)      │
│  editor (settings)    left canvas + right sidebar drag editor       │
│  styles/globals.css   reference classes/tokens (DESIGN.md)          │
└───────┬──────────────────────────────────┬──────────────────────────┘
        │ Firebase Auth + Firestore        │ localStorage: active-template choice
        ▼                                  ▼
   Firebase Auth / Firestore          Browser storage (device-local)
   settings/templates doc
   Excel file ──FileReader/XLSX──▶ in-memory rows ──canvas──▶ preview/print
   Print popup ──▶ TSC TTP-244 Pro (100×40mm, text stickers)
```

### Module responsibilities

| Module | Responsibility | Doc |
| --- | --- | --- |
| `lib/firebase.js` | App init from env, `auth`, `db`, auth helpers | [LOGIN_LOGIC.md](./LOGIN_LOGIC.md) |
| `lib/templateStore.js` | Firestore `settings/templates` load/seed/migrate-once/subscribe/save; localStorage fallback | [DATABASE.md](./DATABASE.md) |
| `components/AppShell.js` | Sidebar shell (nav Generator/History/Templates, user+logout) for authenticated pages (DEC-015) | [DESIGN.md](./DESIGN.md) |
| `lib/excel.js` | FileReader → `XLSX.read` → template header mapping → normalize/validate rows | [EXCEL_LOGIC.md](./EXCEL_LOGIC.md) |
| `lib/sticker.js` | Render text stickers on canvas from positioned template elements; print popup | [CANVAS_LOGIC.md](./CANVAS_LOGIC.md) |
| `lib/templates.js` + settings page | Default template (attachments), CRUD + active template in localStorage, import/export JSON | [TEMPLATE_LOGIC.md](./TEMPLATE_LOGIC.md) |
| Generator page | Auth guard, upload/preview, generate, print orchestration | [FLOW.md](./FLOW.md) |

## 3. Data Flow

```
.xlsx (browser) ──▶ mapped/normalized rows (memory only)
                      ├─▶ preview table
                      └─▶ per row × qty: template lines ──▶ canvas PNGs
                                                       ├─▶ preview grid
                                                       └─▶ print popup ──▶ TSC printer
Templates ──▶ localStorage (device)        Nothing else persists. Refresh = re-upload.
```

## 4. Confirmed Architectural Decisions

- **No approval** (DEC-009): any signed-in user generates directly; no admin roles/surfaces for requests exists.
- **No upload storage** (DEC-009 stands): Excel/stickers never persisted. **Templates** are shared in Firestore `settings/templates` (DEC-013): creator-only edit/delete, immutable default (edits fork), per-user active selection local; localStorage is fallback/import source only.
- **Text-only stickers** (DEC-010): no QR bitmap/payload; default canvas = attached BarTender layout; size line `WIDTH X HEIGHT X THICKNESS MM`.
- **Customizable via in-app templates** (DEC-011): Excel mapping, canvas lines/styles, label/logo settings edited in-app; defaults from attachments.
- Stack parity retained (DEC-001): Next.js Pages Router, JavaScript, Tailwind available, Firebase Auth, XLSX, Lucide.

Open details tracked in [DECISION.md](./DECISION.md): route names (DEC-005), styling primacy (DEC-003), logo placement/supply (DEC-011 note), template storage mechanics confirmation.
