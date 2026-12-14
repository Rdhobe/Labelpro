# DESIGN — UI/UX Principles, Tokens, Components

**Status:** v4 brand palette implemented 2026-12-13 (DEC-017) on v3 shell — **Navy #0B1F4B · Blue #0866E8 · Orange #FF8A00** (supersedes indigo-slate colors of DEC-015; sidebar shell + compact density retained). New Labelpro logo in `public/logo.png` (white backing chip on dark surfaces so navy wordmark reads). Sticker appearance spec: [CANVAS_LOGIC.md](./CANVAS_LOGIC.md).

**Logo usage (2026-12-13):** `vevij_stickers/public/logo.png` (V mark, black/red) shown in sidebar brand, landing nav + footer, login header, route loader, and as favicon (`_app.js` icon link). Root GitHub `README.md` embeds it via relative path.

**Landing (redesigned 2026-12-13):** product-specific, not generic — glass nav with logo, hero copy tied to door-frame/Excel workflow with floating sample-sticker mock + feature chips, stat strip (100×40mm / row×QTY / drag editor / private history), 3-step "how it works", bento features with mini editor-canvas mock, CTA + footer with logo.

## v3 (2026-12-13, DEC-015)

- **Shell:** `components/AppShell.js` — fixed 228px sidebar (brand badge, Generator/History/Templates nav with active gradient pill, user avatar-email + Logout at bottom); collapses to horizontal top bar under 900px. Landing/login stay standalone showcases.
- **Palette:** indigo-slate — primary gradient `#6366f1 → #4338ca`, slate-950/900 glass surfaces, `rgba(148,163,184,.18)` borders, indigo-tinted badges/chips/tables; dark form controls (`color-scheme: dark`).
- **Density:** compact pro — card padding 1.2rem, 13–14px controls, tighter tables/buttons; pages are title-row + glass bars, no oversized heroes inside the app.
- **Motion:** retained v2 keyframes (fadeUp/popIn/floaty/shimmer/pulse) + sidebar hover slide/active states; `prefers-reduced-motion` respected.
- **Editor:** dotted-grid stage, hover dashed outline, selected solid outline + resize handle + field/size tag; sticky right sidebar inside shell main.

## v2 (2026-12-12)

- **Backdrop:** `.app-bg` fixed deep gradient + radial orbs + faint grid mask (wraps all pages in `_app.js`); content `.container` z-index above.
- **Surfaces:** white gradient cards (`--shadow-card`, radius 22px, hover lift), `.glass-bar` translucent blur bars for headers/template picker on dark.
- **Motion:** `--ease cubic-bezier(.22,1,.36,1)`; `fadeUp` page/card entrances (staggered via inline `animationDelay`), `popIn` login/results, `floaty` hero sticker, `gradientPan` on `.gradient-text` + button hover, `shimmer` progress fill, `pulseSoft` loader logo; hover lifts on feature cards/sticker figures/chips; `prefers-reduced-motion` disables animation.
- **Buttons:** inline-flex icon+text (fixes stacked layout), gradient primary with hover shift/lift, secondary ghost→fill hover, visible focus rings.
- **Generator:** always-visible template picker bar (select + badges), Excel **dropzone** (drag-over state), animated progress.
- **Editor:** dotted-grid stage, hover dashed outline, selected solid outline + resize handle + field/size tag; sticky right sidebar.
- **Landing:** gradient headline, floating sample sticker mock, icon-badge feature cards with hover tilt.

## 1. Principles

- **Parity where it helps:** landing/login look familiar to Vevij QR users (same tokens below).
- **One job per page:** landing → login → generator (upload/generate/print) → settings (templates).
- **Printer truth:** preview stickers must match print output (same canvas render); settings live-preview uses a sample row.

## 2. Global Tokens (reference `globals.css`)

| Token | Value |
| --- | --- |
| Font | `Inter` (300–700) + system fallbacks |
| Body background | `black` (reference; content in cards/containers — verify visually at port) |
| Primary gradient | `linear-gradient(135deg, #667eea 0%, #764ba2 100%)` (`.btn-primary`, loader ring, accents) |
| Primary solid | `#667eea`; headings `#2d3748`; muted text `#64748b` |
| Card | `rgba(255,255,255,.95)`, blur 10px, radius 20px, padding 2rem, soft shadow, `1px solid rgba(255,255,255,.2)` |
| Container | max-width 1200px, centered, 20px side padding |
| Motion | `pageEnter` 300ms fade/rise; spinner `spin 1s`; logo pulse 1.2s |

## 3. Core Components/Classes (port)

`.btn-primary` / `.btn-secondary`, `.form-group/.form-label/.form-input`, `.error-message`, `.hero-*`, `.feature-grid/.feature-card`, `.loading/.spinner`, route loader `.global-loader` (120px, dark scrim, `/logo.png`). Icons via `lucide-react` (`Shield`, `Upload`, `Mail`, `Lock`, `User`, `Eye`, `EyeOff`, `ArrowLeft`, `Settings`, `Printer` as needed).

## 4. Page States

| Page | States |
| --- | --- |
| Landing | Auth-resolving spinner → hero/features (signed out) or redirect (signed in) |
| Login / Signup | Sign-in card (`/login`) and signup card (`/signup`, name/company) with password visibility, loading submit, inline errors |
| Generator | Upload progress/error, mapped preview table, generation progress + partial-failure notice, sticker preview grid, Print button (popup-blocked guidance) |
| Settings (drag editor) | Template list (create/duplicate/delete/set-active); **left:** sticker canvas (select/drag/resize elements, drop columns to add, live preview); **right sidebar:** draggable Columns list, selected-element editor (format, font, size slider, bold/align, auto-fit, x/y/w/h), Actions (duplicate/delete/layer order), Layers, Sticker size (W×H), label/logo settings; save validation errors; import/export actions |

No status pills, request sidebars, admin dashboards, or roles panels (removed design).

## 5. Sticker Design Contract (default template)

From the attached BarTender sample ([CANVAS_LOGIC.md](./CANVAS_LOGIC.md)): white 100×40mm label, centered bold text lines — `WO.NO- …`, DESCRIPTION, `W X H X T MM`, PROJECT, smaller sub-line; optional logo element per template. All lines/styles/label size are Settings-driven at runtime; the contract here is only the **default** look.

## 6. Accessibility / Responsiveness

- Labelled inputs, real buttons, `role="status"` loaders (reference `_app` pattern).
- Generator/settings usable at mobile widths; tables scroll within their container rather than breaking layout.
- Keep dark-text-on-light-card contrast baseline; avoid muted text directly on the black body background.

## 7. Open Design TODOs

- [ ] DEC-003: globals.css-first vs Tailwind-first (proposed: globals.css primary).
- [ ] Replace reference illustration placeholders with real Stickers artwork or remove them.
- [ ] Branding sweep: "Vevij QR" → "Labelpro" (title, hero, footer); logo asset for loader (reference uses `/logo.png`).
- [ ] Logo element default in Default Template (in sample BarTender workspace, above label — placement TBD per DEC-011).
