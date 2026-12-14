# TESTCASE — Manual Verification Cases

**Status:** No automated tests exist. All cases **Planned** (run at build phase; never report passed without running). Revised 2026-12-11 for DEC-009/010/011 (direct generate, text stickers, template settings).

## 0. Execution Log

- **2026-12-13 logo + landing redesign:** logo placed (sidebar, landing nav/footer, login, favicon, loader already had it); root GitHub README created; landing rebuilt product-specific (hero sticker mock, steps, bento). Lint clean, build passes, smoke `/` + `/logo.png` 200. Owner visual QA pending; changes **not committed yet**.

- **2026-12-13 UI v3 redesign (DEC-015):** full redesign implemented per owner picks (dark glass + sidebar shell + indigo-slate + compact). Lint clean, build passes, prod smoke all 5 routes HTTP 200. Owner visual QA pending (hard-refresh localhost:3000): sidebar active states, mobile collapse <900px, dark contrast on tables/inputs, editor selection/drag still works inside shell.

- **2026-12-13 private history (DEC-014):** implemented `lib/history.js` + `/history` page + owner-only rules (`users/{uid}/sticker_history`). Generator saves batch (rows+snapshot+counts) after successful generation with non-fatal warning on failure; History lists own batches realtime, view-rows, re-generate+print from snapshot, owner delete. Lint clean, build passes (new `/history` route), prod smoke `/history /stickers /settings` HTTP 200. **Live two-user isolation + save/reprint pending Firebase deploy + browser QA (TC-HIST below) — not yet marked passed.**

- **2026-12-12 UI overhaul + selection fix:** Owner reported (screenshots) canvas text unselectable on `/settings` and no template dropdown on `/stickers`. Root causes fixed: (1) stage `onPointerDown` deselected on bubble after element select — now element handler `stopPropagation()` + stage deselects only when clicking the stage itself; selected element also gets solid outline, handles, font-size tag, hover outline, dotted stage grid. (2) Template selector was rendered only when `templates.length > 1` — now **always visible** as a template bar (select + size/elements/owner badges) on the generator. UI v2 (`styles/globals.css` rewrite): animated gradient backdrop/grid, glass bars, gradient buttons (inline-flex icon+text fixes stacked buttons), fade/pop/float animations, shimmer progress, drag-and-drop Excel dropzone, sticky editor sidebar, `prefers-reduced-motion` support. Verified: lint clean, build passes, prod smoke `/ /login /stickers /settings` all HTTP 200. **Manual retest needed by owner:** click-select/drag/resize on canvas (TC-TPL-03/04), template dropdown with 1 template, dropzone upload.

- **2026-12-11 implementation verification (passed):** `npm run lint` clean (after fixing 5 `react-hooks/set-state-in-effect` errors: auth-loading initial state + targeted disables for localStorage hydration); `npm run build` passes with routes `/`, `/login`, `/settings`, `/stickers`, `/api/hello`; production server smoke: `/`, `/login`, `/stickers`, `/settings`, `/example.xlsx` all HTTP 200 (example = 16,836 bytes); script-verified `example.xlsx` headers + 1 prefilled row (`707.48…`) and default-template format resolution (`1080 X 2345 X 223 MM` etc.).
- **2026-12-12 Firestore templates verification (code/logic passed, runtime pending):** pure-logic script verified default locked (`isEditableBy(default)=false`), fork becomes owned (`ownerId/ownerEmail` set, `isDefault=false`), other's template not editable, sanitize forces default owner null; lint+build clean; prod-server smoke `/stickers`+`/settings` HTTP 200. Live Firestore seed/migrate/rules **not yet tested** (no Firebase env/project yet).
- **Pending manual (not yet run):** TC-AUTH sign-in flows (needs Firebase `.env.local`), TC-TPL drag interactions in a browser, TC-STK canvas rendering in a browser, TC-PRINT on the physical TSC printer, TC-SMOKE-03 network check, TC-TPL-11…13 below. Do not mark these passed until executed.

## 1. Current Coverage

| Suite | Reality |
| --- | --- |
| Automated | None (no framework in scaffold/reference) |
| Lint/build | Scaffold verified passing 2026-12-11 (`npm run lint`, `npm run build`); re-run after every build-phase change |
| Manual/browser/printer | Required for everything below |

## 2. Auth (TC-AUTH)

| ID | Case | Expected |
| --- | --- | --- |
| TC-AUTH-01 | `/` logged out / logged in | Landing shown / redirected to generator |
| TC-AUTH-02 | Signup: empty name, short pw, mismatched confirm, duplicate email | Exact mapped messages ([LOGIN_LOGIC.md](./LOGIN_LOGIC.md) §3b) |
| TC-AUTH-03 | Sign-in wrong/unknown, then correct | Mapped errors, then lands on generator |
| TC-AUTH-04 | `/login` while signed in; generator while signed out | Redirect to generator / to login respectively |
| TC-AUTH-05 | Signup↔login links + password eye toggles work | `/signup` and `/login` link to each other; input type flips |
| TC-AUTH-06 | Logout | Back on `/login`; generator locked again |
| TC-AUTH-07 | Any ordinary signed-in account | Can upload + generate directly (no approval/role gate) |
| TC-AUTH-08 | Signup with full name + company | Lands on generator; Auth `displayName` = full name (user chip); `users/{uid}` doc `{name, company, email, createdAt}` written |
| TC-AUTH-09 | User B reads A's `users/{A}` profile doc (console/SDK) | Permission denied |
| TC-AUTH-10 | Signup while Firestore rules are undeployed/unreachable | Account still created + name saved to Auth; profile doc failure only logged (no blocking error) |

## 2b. History (TC-HIST) — needs deployed Firestore + two signed-in users

| ID | Case | Expected |
| --- | --- | --- |
| TC-HIST-01 | Generate stickers as User A | Batch appears in A's `/history` (date, template, rows/stickers counts); save confirmation shown on generator |
| TC-HIST-02 | Sign in as User B | B's history does **not** contain A's batch (empty or only B's own) |
| TC-HIST-03 | B tries direct Firestore read of A's `users/{A}/sticker_history` docs (console/SDK) | Permission denied |
| TC-HIST-04 | A opens history record → View rows | Normalized rows match the original upload |
| TC-HIST-05 | A re-generates + prints from history after editing that template in Settings | Reprint uses the **snapshot** template from generation time, unchanged |
| TC-HIST-06 | A deletes a record | Gone from A's list; B unaffected |
| TC-HIST-07 | Generate with Firestore unavailable/rules undeployed | Stickers still shown/printable; warning that history save failed |

## 3. Excel (TC-XL)

| ID | Case | Expected |
| --- | --- | --- |
| TC-XL-01 | Default-format file (headers incl. `HIGHT`, `THICKNESS`) | Preview rows normalized: woNo/description strings, numbers numeric, flatNo text |
| TC-XL-02 | Screenshot-style file **without** `THICKNESS` column | Clear error naming missing `thickness` mapping (default template requires it) |
| TC-XL-03 | Headers renamed/reordered (`HEIGHT`, `WO NO`, shuffled columns) | Maps via aliases/normalization without code changes |
| TC-XL-04 | User remaps a header in Settings, re-uploads same file | New mapping applies; preview reflects it |
| TC-XL-05 | Empty sheet; non-numeric width/height/thickness/qty; qty 0/negative | Field-named errors; no preview/generation |
| TC-XL-06 | Numbers stored as text | Coerced correctly |
| TC-XL-07 | Second upload replaces first; refresh page | Old rows gone; after refresh upload is gone entirely (nothing stored) |
| TC-XL-08 | Download example Excel (`/example.xlsx`, static) | File opens with default headers (`WO. NO…QTY` incl. `THICKNESS`) and exactly one prefilled real row (`707.48 | MAIN DOOR FRAME | 2345 | 1080 | 223 | KUMAR PROPERTIES | | 1`); uploading it generates one default sticker |

## 4. Templates (TC-TPL)

| ID | Case | Expected |
| --- | --- | --- |
| TC-TPL-01 | Open Settings fresh | Built-in Default Template active; left canvas shows attached-sample sticker; right sidebar lists all columns |
| TC-TPL-02 | Create/duplicate/rename/delete template; set active | List correct; generator uses active template |
| TC-TPL-03 | Drag `flatNo` (and another column) from sidebar onto canvas | New element appears at drop point with that column's sample value; select + edit format (e.g. `FLAT-{flatNo}`) in sidebar |
| TC-TPL-04 | Drag an element to move it; drag resize handles; change font size slider/bold/align in sidebar | Position/size/style update live on canvas and in generated stickers |
| TC-TPL-05 | Edit size element format order; toggle auto-fit; hide an element via Layers | Rendering reflects each change (incl. overflow behaviour) |
| TC-TPL-06 | Save invalid template (no elements / required field unmapped) | Validation error; previous valid template retained |
| TC-TPL-07 | Reload browser | Custom templates + active choice persist (localStorage) |
| TC-TPL-08 | Export JSON → clear storage → import | Template restored identically |
| TC-TPL-09 | Corrupt localStorage value | App falls back to Default Template instead of crashing (proposed behaviour) |
| TC-TPL-10 | Change sticker size (W×H) in sidebar | Canvas + print `@page` size follow the setting |
| TC-TPL-11 | Edit the built-in Default Template and Save | A **new** template owned by you is created; Default Template in Firestore/code is unchanged for everyone |
| TC-TPL-12 | User A creates a template; User B signs in | B can select/use it to generate; B's Save forks a B-owned copy — B cannot overwrite/delete A's original (Delete disabled, lock banner shown) |
| TC-TPL-13 | First sign-in with pre-Firestore localStorage templates | They import into `settings/templates` once (owned by importer); second sign-in/device does not duplicate them |

## 5. Stickers (TC-STK)

| ID | Case | Expected |
| --- | --- | --- |
| TC-STK-01 | Sample row: WO 707.48, MAIN DOOR FRAME, W1080 H2345 T223, KUMAR PROPERTIES | Lines: `WO.NO- 707.48` / `MAIN DOOR FRAME` / `1080 X 2345 X 223 MM` / `KUMAR PROPERTIES` (+ configured sub-line), centered bold, nothing clipped |
| TC-STK-02 | QTY=15 row | 15 identical stickers generated with progress |
| TC-STK-03 | Long description/project values | Auto-fit shrinks (or wraps per template) within 100×40mm; no overflow |
| TC-STK-04 | Empty optional values (e.g. no sub-line configured) | Those lines omitted cleanly, remaining lines re-centered |
| TC-STK-05 | Template with logo enabled | Logo renders at configured position (once DEC-011 placement is confirmed) |
| TC-STK-06 | Many rows | Progress advances; a failing row is counted/reported, others still generate |

## 6. Print (TC-PRINT) — TSC TTP-244 Pro, 100×40mm roll

| ID | Case | Expected |
| --- | --- | --- |
| TC-PRINT-01 | Print generated stickers | One label per page at exactly 100×40mm, 100% scale, no headers/margins, text matches preview |
| TC-PRINT-02 | Auto-print + auto-close | Dialog opens after images load; popup closes after printing |
| TC-PRINT-03 | Popup blocked / nothing generated | Friendly guard alerts |
| TC-PRINT-04 | Physical legibility | Bold lines readable at arm's length; 2mm safe margins respected on real roll |

## 7. Smoke (TC-SMOKE)

| ID | Case | Expected |
| --- | --- | --- |
| TC-SMOKE-01 | `npm run lint` + `npm run build` | Pass (record output) |
| TC-SMOKE-02 | Generator/settings at ~375px | Usable; tables scroll internally |
| TC-SMOKE-03 | No network storage calls during upload/generate | Only Firebase Auth endpoints; Excel never leaves browser (DevTools Network check) |

## 8. Proposed Automation (stage 2)

Extract pure helpers (header normalization/mapping, row normalization/validation, template line formatting) and unit-test them (Vitest proposed) against TC-XL/TC-TPL expectations. Canvas/printer cases stay manual.
