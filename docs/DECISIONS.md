# Decisions

| Topic | Status | Direction |
| --- | --- | --- |
| Repository | Agreed | Private GitHub repository |
| Current scope | Authorized 2026-11-26 | Implement the planned application and deploy on the user's server |
| Interface | Agreed | Utility-first, no filler copy or default AI decoration |
| Platform | Proposed | Installable PWA |
| Stack | Implemented 2026-11-26 | Node.js 24, built-in SQLite, buildless browser JavaScript; no runtime npm dependencies |
| Hosting | Implemented 2026-11-26 | Separate Docker Compose project behind existing Nginx Proxy Manager and HTTPS |
| Brand | Proposed | Home. with simple house mark and neutral palette |
| Language | Open | English or Norwegian interface |
| Registration | Required | Public email registration, verification through Resend |
| Households | Required | Any verified user can create a household and invite others; private tenant data |
| Expenses | Required | Shared purchases and equal, percentage or fixed splits |
| Permissions | Open | Confirm owner/admin/member capabilities and departure rules |
| Reminders | Implemented 2026-11-26 | Opt-in daily email and per-device push; categories, 0–14 day lead, local time/zone and optional overdue reminders |
| Payment shares | Open | Confirm actual amounts, deadlines and recipients |

Record new decisions with date, participants, context, alternatives and rationale. Do not silently change agreed decisions.

## 2026-11-26: implementation and deployment

The user explicitly requested implementation, Resend integration and deployment using their existing server and Nginx Proxy Manager. The implementation retains the logo, restrained green interface, public verified registration and household isolation. English is the initial interface language, following the existing plans; residents can review that choice.

The earlier framework/backend proposals were replaced with Node's standard library and SQLite to keep deployment small and avoid runtime dependency installation. A separate mail worker receives a domain-restricted Resend sending credential. Production configuration and credentials stay on the server; the repository contains templates only. Owner/admin/member permissions and departure safeguards are documented in OPERATIONS.md. Financial amounts, households and people are never hardcoded in production.

## 2026-11-26: reminders and AI maintenance

The user requested configurable email timing, push notifications, Safari Home Screen polish and an up-to-date GitHub handoff for future AI contributors. The existing worker and standard Node cryptography implement encrypted Web Push without a new runtime dependency. Additive SQLite migrations preserve existing accounts and email consent. Notifications remain date-based daily summaries, with generic lock-screen text and explicit permission per device. AI_HANDOFF.md records design lessons, code ownership, limits and branch/PR integration rules; it deliberately excludes private deployment details.

## 2026-11-26: category schedules and push latency

At the user’s request, chore and payment reminders have independent lead days and clock times. Existing shared choices migrate into both categories without being reset. Separate event keys/tags retain independent delivery. Push and email processing now run independently in the existing worker, using one-second queue checks and bounded push concurrency; push requests high urgency and reuses VAPID authorization for an hour. No new dependency, service or credential was introduced. Provider and device delays remain outside the app’s control.

## 2026-12-28: shared fund, rotation, swiping, event push and graphics

Requested by the user. These choices replace earlier rules where they differ.

- **Shared fund:** the member who holds the real account is the only one who can change its ledger. Entries are never edited; mistakes are reversed and a balance correction needs a reason. Contributions repeat every 1–52 weeks or 1–12 months with an amount per person. Changing the plan affects later dates only.
- **Vipps:** phones get a button and computers a QR code; both open Vipps on the person being paid. The link cannot carry an amount, so the button copies it. The payer can pay part of a total. Nothing is recorded until the payer taps “I’ve paid”. The recipient still confirms.
- **Vipps button:** uses the official wordmark and values from Vipps’ own button. It is built in rather than loaded from Vipps, so the content security policy stays strict and no visitor data goes to them before the tap.
- **Vipps number:** required when creating an account and when saving the account form in Settings, as a Norwegian mobile number. Existing residents are asked for it on Home but are not locked out. Household members see it in the payment sheet.
- **Rotation:** a rotation has a turn separate from the current assignee, so a swap no longer changes the order. The person who was helped covers the helper’s next turn once. “Least busy” counts chores done in the last 30 days plus open ones. The next date is never set in the past.
- **Event push:** on by default for devices that have already enabled push, with a switch per category. Text stays generic unless the person turns on names and amounts.
- **Graphics:** flat colour graphics are now part of the interface. The artwork, icons and jar were supplied by the user on the same day and are used unchanged. The fund has an optional goal because the jar measures balance against a goal.
