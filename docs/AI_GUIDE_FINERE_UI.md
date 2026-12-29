# AI guide: fund, rotation, swiping and event push

For the AI assistant that reviews, integrates or continues this work. `AGENTS.md` and `docs/AI_HANDOFF.md` still apply; this file covers only the change on `claude/finere-ui`, based on `feat/household-app` at `1ae99ef`.

This describes a contribution. It does not authorize a merge or a deployment; the maintainer decides both.

## Start here

1. Read the 2026-12-28 entries in `docs/DECISIONS.md`, `docs/DESIGN.md` and `docs/ARCHITECTURE.md`.
2. Use Node 24 or newer and run `node --test tests/*.test.mjs`. All 40 tests should pass. New behavior is covered in `tests/household.test.mjs`.
3. Run `node backend/server.mjs` with a throwaway `DATABASE_PATH`. Never use the production database.

## Where things are

| Area | Files |
| --- | --- |
| Shared fund: plan, dues, ledger, permissions | `backend/funds.mjs` |
| Whose turn it is, swaps, least busy, away | `backend/rotation.mjs` |
| Who gets which push, badge count | `backend/notify.mjs` |
| Routes: `pay`, `away`, `rules`, `funds`, `dues`, chore `edit` | `backend/server.mjs` |
| Tables and additive columns | `backend/db.mjs` |
| Swipe between pages, pull sheet down | `frontend/swipe.js` |
| Title-to-artwork mapping, landscape on the balance card | `frontend/art.js` |
| Supplied artwork and jar, used unchanged | `frontend/icons.js`, `frontend/jar.js` |

## Rules to keep

- **Fund balance is the sum of `fund_entries`.** Do not store a balance or edit an entry. Correct mistakes with a reversal.
- **Only `funds.holder` writes the ledger**, including household owners and administrators. The server enforces it.
- **Sent is not confirmed.** The payer marks a payment as sent; the recipient confirms it.
- **Vipps numbers are personal data.** `users.vipps` is required at sign-up and in Settings and shown only to members of the same household. Keep it out of push, email, logs, audit entries and the export.
- **Profile pictures are personal data too.** They live in `pictures`, not in `users`, so ordinary account reads do not load them. Use `avatar()` to show a person; it handles the picture and the initial.
- **Vipps only opens.** The link uses the personal code format that Vipps documents (`https://qr.vipps.no/28/2/01/031/47<number>?v=1`). Scanned on a real phone it opened Vipps on the right person. The amount is copied, and the sheet tells the payer to enter it. Computers show the same link as a QR code, drawn in the page by `frontend/qr.js`. The amount is not in the link: older links used undocumented `a` and `m` parameters, which reportedly no longer work. Vipps also advises against building `vipps://` links and marks the clear-text personal code as deprecated, so retest this link if it stops working. Do not mark anything as paid from that tap. Vipps does not report private payments back, so the payer sets the amount in the sheet and can correct it on return. `/pay` takes `amount` (what was paid) and `total` (what was shown); part payments cover the oldest due expense first. Fund contributions are always paid in full.
- **`turn` and `assignee` are different.** `turn` is the rotation slot; `assignee` is who does it now. `owed` holds one repaid turn per accepted swap.
- **Push text has two versions.** `generic` must never contain names, titles or amounts. `detail` is used only when `notify_details` is on.
- **A push event belongs in the same transaction** as the change it describes. Give it a stable key so a retry cannot send it twice.
- **All amounts are integer øre.** Scope every new query to the household.

## Common changes

- **New push event:** call `tell(...)` in the route, using one of `CATEGORIES`. A new category also needs a `notify_*` column in `db.mjs` and a switch in `renderSettings`.
- **New frontend module:** add it to `staticFiles` in `server.mjs` and `SHELL` in `sw.js`, then raise `CACHE`.
- **New page:** add it to `PAGES` and `pageContent` in `app.js`. Add it to `TABS` only if it should be in the phone dock and swipe order.
- **Artwork for a word:** add the Norwegian and English word to `subjects` in `art.js`.
- **Styles:** the CSP blocks `style="..."` in markup. Use a class, or `element.style` from JavaScript.

## Before deployment

- Back up the database first. The migration adds five tables (`absences`, `rules`, `funds`, `fund_dues`, `fund_entries`) and new columns on `users` and `chores`. It removes nothing.
- Rebuild and restart both the app and the worker. The worker creates fund dues and sends push, so an old worker leaves those features incomplete.
- Rolling back to the old code leaves the new tables unused. Restore the backup only if the data itself must go back.
- Event push is on by default for devices that already enabled push. Tell residents, since they will receive more notifications.

## Not verified

Tested in Chromium with touch emulation, at 320 and 390 px, in light and dark mode, and on desktop. Swiping, and sheets with the keyboard open, were also tested in Safari in the iPhone 17 simulator. Not tested on a physical iPhone. Check there:

- swiping, and vertical scrolling without accidental page changes
- bottom sheets with the keyboard open
- push arrival, the page it opens and the icon badge
- the Vipps button: does it open on the right person, with and without Vipps installed

## Open decisions for the maintainer

- Should the interface stay in English?
- Should fund changes require an administrator, or is any member allowed to create a fund, as now?
