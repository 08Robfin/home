# Decisions

| Topic | Status | Direction |
| --- | --- | --- |
| Repository | In use | GitHub; `main` is the only source of truth |
| Interface | In use | Utility-first, no filler copy or default AI decoration |
| Platform | In use | Installable PWA with Web Push; private data requires a connection |
| Stack | In use | Node.js 24, built-in SQLite, buildless browser JavaScript; no runtime npm dependencies |
| Hosting | In use | Separate Docker Compose project behind Nginx Proxy Manager and HTTPS |
| Brand | In use | Home. with a simple house mark |
| Language | In use | Bokmål (default), Nynorsk, English and Northern Sámi |
| Registration | In use | Invitation required on home.robfin.no; open on self-hosted installations; email verified through Resend |
| Households | In use | Verified users can create households and invite others; data is private to each household |
| Expenses | In use | Shared purchases with equal, percentage or fixed splits |
| Permissions | In use | Owner, admin and member, as described in OPERATIONS.md |
| Reminders | In use | Opt-in daily email and per-device push with separate chore and payment schedules |

Record new decisions with date, participants, context, alternatives and rationale. Do not silently change agreed decisions.

## 2026-11-26: implementation and deployment

The user explicitly requested implementation, Resend integration and deployment using their existing server and Nginx Proxy Manager. The implementation retains the logo, restrained green interface, public verified registration and household isolation. English is the initial interface language, following the existing plans; residents can review that choice.

The earlier framework/backend proposals were replaced with Node's standard library and SQLite to keep deployment small and avoid runtime dependency installation. A separate mail worker receives a domain-restricted Resend sending credential. Production configuration and credentials stay on the server; the repository contains templates only. Owner/admin/member permissions and departure safeguards are documented in OPERATIONS.md. Financial amounts, households and people are never hardcoded in production.

## 2026-11-26: reminders and AI maintenance

The user requested configurable email timing, push notifications, Safari Home Screen polish and an up-to-date GitHub handoff for future AI contributors. The existing worker and standard Node cryptography implement encrypted Web Push without a new runtime dependency. Additive SQLite migrations preserve existing accounts and email consent. Notifications remain date-based daily summaries, with generic lock-screen text and explicit permission per device. AI_HANDOFF.md records design lessons, code ownership, limits and branch/PR integration rules; it deliberately excludes private deployment details.

## 2026-11-26: category schedules and push latency

At the user’s request, chore and payment reminders have independent lead days and clock times. Existing shared choices migrate into both categories without being reset. Separate event keys/tags retain independent delivery. Push and email processing now run independently in the existing worker, using one-second queue checks and bounded push concurrency; push requests high urgency and reuses VAPID authorization for an hour. No new dependency, service or credential was introduced. Provider and device delays remain outside the app’s control.

## 2026-12-30: one branch

The maintainer decided that `main` holds the running application and is the only source of truth. `feat/household-app` was merged with its history, and new work and deployments start from `main`. The safeguards for unreliable connections (request IDs, the offline block, change checks and server-confirmed saving) are deliberate and stay.
