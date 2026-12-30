<p align="center"><a href="https://home.robfin.no/"><img src="https://raw.githubusercontent.com/08Robfin/home/main/docs/home/mark.svg" width="94" alt="Open Home"></a></p>
<h1 align="center">Home.</h1>
<p align="center">Share chores, split bills and keep track of the household fund with the people you live with.</p>
<p align="center"><strong><a href="https://home.robfin.no/">Open Home →</a></strong> · <a href="#move-in">Get started</a> · <a href="#running-home-yourself">Self-hosting</a></p>

[![The chore rotation and a kitchen fund with 2,960 kr saved towards a 5,000 kr goal](https://raw.githubusercontent.com/08Robfin/home/main/docs/home/cover.png)](https://home.robfin.no/)

## Languages

Choose Bokmål, Nynorsk, English or Northern Sámi under Settings → Account. Nynorsk and Northern Sámi are awaiting language review. [Contribute translations](https://github.com/08Robfin/home/blob/feat/household-app/docs/TRANSLATING.md).

## Move in

Sign in with your preview account, or follow an invitation and verify your email. Public registration will open later. If someone invited you, sign in with the address they used and choose **Join household**. You can open Home on another device without reopening the email. If you see no households, check the address on screen and choose **Refresh invitations** or **Switch account**.

Already in a household? Tap its name to find invitations or switch homes. Owners and admins can open **Invite & manage invitations** to check status, resend an invitation or revoke it.

On your phone, swipe between **Home**, **Chores**, **Payments** and **Shopping**. Open **More** for the shared fund, house rules and settings. On a computer, use the sidebar. Each page has its own link, such as [Chores](https://home.robfin.no/#chores) or [Payments](https://home.robfin.no/#payments). Refreshing keeps you on that page. Browser Back and Forward work between pages.

<p align="center">
  <img src="https://raw.githubusercontent.com/08Robfin/home/main/docs/home/home.jpg" width="31%" alt="Home showing balances above a fjord and upcoming payments">
  <img src="https://raw.githubusercontent.com/08Robfin/home/main/docs/home/payments.jpg" width="31%" alt="Amounts owed to flatmates and the house fund in dark mode">
  <img src="https://raw.githubusercontent.com/08Robfin/home/main/docs/home/shopping.jpg" width="31%" alt="A shared shopping list with quantities and illustrated items">
</p>

## A week at Maple House

**Monday is bathroom day.** Alex can open **Week plan** to see upcoming turns and absences. A chore can follow a fixed order or go to someone with a lighter workload. Mark yourself away to hand off eligible chores.

Under **Your chores**, choose **Swap or ask for help**. Pick a flatmate and select **Nothing in return** for one-time cover, or choose one of their chores to trade. Both assignments stay in place until they accept. Only the assigned person can check off a chore. Rotation skips the last person when another participant is available.

**Nora bought groceries.** Split 846 kr three ways and each person’s share is 282 kr. You can also pick participants, enter percentages or set individual amounts. Attach a receipt, set up monthly bills and record partial repayments. Use **Only due now** to leave future expenses out. Partial payments cover the earliest due dates first. Payments stay visible until confirmed. Fully paid expenses move to **Settled**, with receipts still available.

**The kitchen needs supplies.** Set a savings goal and a weekly or monthly contribution plan. The jar shows the recorded balance against the goal. Only the fund holder records money in and out or confirms contributions. Marking a contribution as sent leaves the balance unchanged until confirmation.

**Someone used the last of the coffee.** Add it to the shared list with a quantity. Everyone can check off purchases and undo a change. Write house rules for the next person who moves in.

For chores and expenses, **Auto** chooses an illustration from the description or category. You can also pick one manually. The creator or a household admin can delete a chore. Deleting an active recurring chore stops future repeats and keeps earlier completions.

<p align="center">
  <img src="https://raw.githubusercontent.com/08Robfin/home/main/docs/home/chores.jpg" width="31%" alt="Recurring chores with the next residents in rotation">
  <img src="https://raw.githubusercontent.com/08Robfin/home/main/docs/home/fund.jpg" width="31%" alt="House fund with a coin jar and monthly contributions">
  <img src="https://raw.githubusercontent.com/08Robfin/home/main/docs/home/rules.png" width="31%" alt="House rules for quiet hours, shelves and guests">
</p>

All screenshots use [synthetic demo households](https://raw.githubusercontent.com/08Robfin/home/main/docs/home/README.md).

## Payments and privacy

Home records payments in Norwegian kroner. It does not hold funds or transfer money. Save your Norwegian mobile number under **Settings → Account** to show it to members of your households when they pay you.

On a phone, the shortcut opens Vipps. The orange **Pay with Vipps** button includes the recipient’s saved number automatically and copies the amount. If no number is saved, choose the recipient in Vipps. On a computer, scan the QR code if the recipient has saved a number. Home generates the code in your browser. Paste or enter the amount and verify the recipient in Vipps. After paying, return to Home, check the amount and tap **I’ve paid**. The recipient confirms what arrived.

Records and receipts are shared with members of the relevant household. Members can export a date range as JSON, including recurring bill details and optional receipt files. Vipps profile numbers stay out of the export. Home needs a connection to load private data and save changes.

## Account and recovery

In [hosted Home](https://home.robfin.no/), open **Settings → Account** to crop or remove your profile photo. Enter your current password to change your email address or password. Changes take effect immediately and sign you out on other devices.

Double-check a new address before saving. It immediately becomes your sign-in and recovery address. Verify it to enable email reminders and automatically see invitations sent to that address.

Forgot your password? Choose **Forgot password?** on the sign-in screen. The link sent to your email works once and expires after one hour.

## Install on your phone

On iPhone, use Safari → Share → Add to Home Screen. Keep **Open as Web App** enabled if shown. On Android, choose **Install app** or **Add to Home screen** in the browser menu.

Choose light, dark or system appearance. Under **Settings → Notifications**, set separate schedules for chores and payments. Devices with push enabled receive updates for chores, expenses, the fund, shopping and house rules by default. Turn categories off individually. Notification text hides names and amounts unless you enable details. Delivery and badge support depend on the device. [iPhone checklist](docs/SAFARI.md)

## Running Home yourself

The [application branch](https://github.com/08Robfin/home/tree/feat/household-app) contains the app, worker and tests. It incorporates changes from PRs #2, #3 and #4. Self-hosted installations support registration. The hosted preview requires an invitation to create a new account.

```sh
git clone --branch feat/household-app https://github.com/08Robfin/home.git
cd home
node --test tests/*.test.mjs
node backend/server.mjs
```

Use Node.js 24 or later. Open [localhost:3000](http://localhost:3000). Home uses SQLite and browser JavaScript with no frontend build step. The web process alone does not deliver verification emails. For a full installation, configure the separate worker and a verified sender. Review the [operations guide](docs/OPERATIONS.md) before updating a running instance.

[Architecture](docs/ARCHITECTURE.md) · [Design](docs/DESIGN.md) · [Contributor guide](CONTRIBUTING.md)

## Credits

Thanks to [@hyperit123](https://github.com/hyperit123) for contributing the shared fund, chore rotation improvements, house rules, push notification updates, mobile swiping, and Vipps payment improvements in [PR #2](https://github.com/08Robfin/home/pull/2). The hosted version incorporates work from that PR.
