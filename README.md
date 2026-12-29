<p align="center"><img src="frontend/icon.svg" width="94" alt="Home."></p>

# Home.

A mobile-first app for shared chores, expenses and shopping. Create an account, verify your email and invite the people you live with.

[Open Home](https://home.robfin.no) · [Application source](https://github.com/08Robfin/home/tree/feat/household-app)

![Home on mobile: household overview, payments in dark mode, and the shared fund](docs/screenshots/overview.jpg)

*Real screens from the working app, captured with a separate demo household.*

## What works

| Area | What you can do |
| --- | --- |
| Households | Create and switch households, send email invitations, manage roles and transfer ownership |
| Chores | Take turns in a visible order or give the next turn to whoever has done least; skip people who are away; swaps are paid back |
| Expenses | Split purchases and recurring bills equally, by percentage or fixed amounts; attach private receipts |
| Repayments | See one total per person, open Vipps on the right person with a button or, on a computer, a QR code, pay all or part, mark it paid and let the recipient confirm receipt |
| Shared fund | One member holds the real account and records money in and out; everyone sees the balance, the history and their recurring contribution |
| House rules | Keep an ordered list of what the household has agreed on |
| Shopping | Keep one shared list with quantities and checked items |
| Accounts | Verified email registration and password reset through Resend; change password, email and profile picture in Settings |
| Notifications | Email and per-device push; separate chore/payment lead times and clock times, time zone and optional overdue reminders; immediate push for chores, payments, the fund, shopping and house rules |

The app has light, dark and system appearance, a floating mobile navigation menu and a desktop layout. On a phone, swipe between pages and the menu pill follows; on a computer, use the sidebar. Zoom stays fixed on touch. Household data is private to its members. Home records repayments; it does not move money or connect to a bank. The Vipps button only opens the Vipps app on the person you pay.

![Light and dark appearances of the real Home mobile app](docs/screenshots/appearance.jpg)

<details>
<summary><strong>Chores, expense splitting and more screenshots</strong></summary>

![Recurring chores and the percentage split preview](docs/screenshots/expenses.jpg)

[All screen captures and their provenance](docs/screenshots/README.md) · [Household switcher](docs/screenshots/mobile-households-light.jpg)

</details>

## Get started

Open [home.robfin.no](https://home.robfin.no), register and verify your email. Create a household or accept an invitation sent to the same address. Use Settings to invite residents and choose reminders. Appearance is available in More and Settings.

On iPhone, use Safari → Share → Add to Home Screen. Android and desktop browsers offer their own install option. Changes require connectivity; private records are not cached for offline access.

## Development

The deployed application source is on `feat/household-app`. PR #1 was closed without merging at the maintainer’s request. This main page contains current documentation and screenshots.

Requires Node.js 24+. No runtime npm dependencies or frontend build step.

```sh
git clone --branch feat/household-app https://github.com/08Robfin/home.git
cd home
node backend/server.mjs
```

Open `http://localhost:3000`. Development data goes into ignored `data/home.sqlite`. Starting the web app alone does not send email.

```sh
node --test tests/*.test.mjs
```

Automated checks cover authentication, password and email changes, profile pictures, tenant isolation, invitations, exact allocations, repayments, receipts, recurrence, shopping, CSRF, reminder timing, DST, subscription isolation, encryption and delivery retries. Provider calls are mocked. A separate approved live Gmail smoke test verified delivery and link behavior; its temporary accounts and records were removed.

## Running it yourself

Node.js 24 and SQLite run in a dedicated Docker Compose project behind Nginx Proxy Manager. A separate worker sends transactional email through Resend. Only that worker mounts the sending key; credentials stay outside source control and browser code. Daily online backups include records and receipts.

See [operations and recovery](https://github.com/08Robfin/home/blob/feat/household-app/docs/OPERATIONS.md) before deploying.

## Notifications on iPhone

Add Home to your Home Screen from Safari, keep **Open as Web App** enabled if shown, and launch it from the new icon. In **Settings → Notifications**, save your schedule and tap **Enable on this device**. Push requires iOS/iPadOS 16.4+ and your permission. Use **Send test notification** to request permission if needed and send a test through the server. Desktop tests cover the protocol; real iPhone delivery still needs device verification.

![Notification preferences in light and dark mode](docs/screenshots/notifications.jpg)

## Project documents

- [AI handoff and PR integration guide](docs/AI_HANDOFF.md)
- [Safari Home Screen verification](docs/SAFARI.md)
- [Product requirements](docs/PRODUCT.md)
- [Design rules and primary references](docs/DESIGN.md)
- [Architecture](https://github.com/08Robfin/home/blob/feat/household-app/docs/ARCHITECTURE.md)
- [Roadmap and remaining work](https://github.com/08Robfin/home/blob/feat/household-app/docs/ROADMAP.md)
- [Coding-agent instructions](https://github.com/08Robfin/home/blob/feat/household-app/AGENTS.md)

Account/household deletion, offline editing and furniture ownership remain future work. Original SVG concepts are retained under `docs/design` as design history. No public license has been selected.
