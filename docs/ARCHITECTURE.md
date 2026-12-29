# Architecture

The first working release uses Node.js 24, its built-in SQLite driver and a buildless browser application. The earlier React/PocketBase stack was a proposal; implementation uses the standard runtime to keep this small self-hosted service deployable without third-party runtime packages.

## Request and email paths

Browser → HTTPS at Nginx Proxy Manager → Home HTTP application → SQLite.

Account or household action → transactional mail outbox → separate mail worker → Resend HTTPS API.

The app and worker share a dedicated persistent SQLite volume, with WAL, foreign keys and busy timeouts enabled. The app is reachable through the proxy network; the mail worker uses its own egress network. Both run as UID 1000 with read-only application files, dropped capabilities and memory limits. No service publishes a host port. Only the mail worker mounts the restricted Resend secret file.

## Identity and tenancy

Passwords use scrypt with independent random salts. Session cookies contain random opaque tokens; only their SHA-256 hashes are stored in the database. Cookies are HttpOnly, SameSite=Lax and Secure for HTTPS deployments. Password resets revoke all existing sessions. Changing the password in Settings needs the current one, revokes every other session and push subscription, and cancels waiting reset and email-change links. A new email address takes effect only when the link sent to it is opened; the old address is told when the change is requested, and a new password cancels it. The app never says whether another account uses an address. Verification, email-change, reset and invitation tokens are random, hashed, expiring and single use. URL fragments keep email link tokens out of proxy request URLs.

Mutation requests require the configured Origin, a custom request header and JSON content. Rate limits persist in SQLite. Household access is checked server-side before each read, mutation, export or receipt download. Participant references and chore assignees must belong to the same household. Verification is required before creating or joining a household. Invitations match the verified account's email.

Owners manage roles, transfer ownership and remove members. Administrators manage invitations, household naming, assignments and recurring bills. Shared expense creation and shopping are available to members. Only an expense author or administrator can void a record or replace its receipt; only its recipient can confirm or reject repayments.

## Financial records and schedules

Expenses, allocated shares and repayments are separate records. Amounts are integer øre in NOK. Equal and percentage allocation use deterministic largest-remainder rounding with stable user-ID tie breaks. Fixed shares must sum to the expense. Pending repayments reserve the unconfirmed amount, preventing overpayment; only confirmed receipts reduce the outstanding balance. Confirmation runs in a transaction and cannot be applied twice.

Expense amounts and participants are immutable. Unsettled mistakes may be voided and recreated; records with sent or confirmed repayments cannot be voided. Audit events retain actor, action and record. Receipts are validated PNG, JPEG or PDF uploads, at most 5 MB, stored inside SQLite and served only to household members. Profile pictures are cropped and redrawn as 256 px JPEGs in the browser, which leaves out the photo's location; the server takes JPEGs up to 100 KB and serves them only to people who share a household.

Monthly bill templates retain an anchor day, including return to the 31st after a shorter month. A unique template/date index prevents duplicate occurrences. Chore completion creates the next dated occurrence and rotates assignment, with a unique parent/date index. Oslo local days define reminders; UTC timestamps define authentication expiry and audit times. A swap changes the current assignment only after the proposed recipient accepts it.

## Email reliability

Email intent is queued in the same database transaction as the originating event. Resend calls have fixed per-message idempotency keys, timeouts and bounded exponential retries. The worker retries transient failures and generic status codes without logging provider bodies or credentials. Pending payloads expire within 23 hours; sent/failed bodies are cleared. Metadata is removed after 30 days. Users opt in to up to one daily summary per category, with independent 0–14 day leads and clock times for chores and payments, a shared time zone and overdue preferences. Provider acceptance is not proof of inbox delivery. No inbound email is processed.

## Web Push

The same background worker processes a separate durable push outbox. Subscriptions are account-scoped and limited to supported browser push HTTPS endpoints without redirects. Node crypto implements RFC 8291 encryption and RFC 8292 VAPID; its encrypted output is checked against the published RFC vector. Signing material is generated server-side in SQLite; only the public verification key is sent to authenticated browsers. Expired subscriptions are removed, retries are bounded, and payloads are cleared after completion. Push previews are generic. The HTTP app still has no Resend key. See [AI handoff](AI_HANDOFF.md) for scheduling semantics, security limits and code ownership.

## Browser and operations

The service worker caches only the static shell. Authenticated API data, receipts and profile pictures use no-store responses; the open page keeps pictures in memory. Offline editing is deferred. Shared records refresh every 20 seconds when visible and idle; background refresh does not replace an open form or expanded expense.

The backup helper uses SQLite's online backup API and verifies integrity. Receipts and profile pictures are part of the snapshot; server credentials are separate and excluded. See [operations](OPERATIONS.md) for restore procedures, limits and the operator-managed deletion process. Automated tests use synthetic data and a mocked provider; they never send live email or query production household records.

## Fund, rotation and event push

`backend/funds.mjs` owns the tables `funds`, `fund_dues` and `fund_entries`. The balance is always the sum of the entries. The worker creates one due per participant and date, protected by a unique index, and catches up after downtime. Only `funds.holder` can write entries or confirm a contribution. A member who holds a fund, takes part in its plan or owes it cannot leave the household.

`backend/rotation.mjs` contains the pure rotation functions plus handover when somebody is away (`absences`). `backend/notify.mjs` checks membership and category preferences, then adds event pushes to the existing outbox in the same transaction as the change. Push payloads carry a page link and a badge count. Shopping additions are combined per person in ten-minute windows. The worker checks the outbox every 250 ms, continues at once while there is work, and first retries after two seconds.

All schema changes are additive. An older version of the app ignores the new tables and columns, but does not create or show fund dues.
