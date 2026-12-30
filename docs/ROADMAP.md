# Roadmap

## Live
- [x] Registration by invitation on home.robfin.no (open when self-hosted), verified email, password reset and secure cookie sessions.
- [x] Resend outbox, separate mail worker, retries and idempotency.
- [x] Household creation and switching, invitations, role checks and guarded departures.
- [x] Household isolation for records, participants, exports and receipts.
- [x] Responsive navigation, empty/error states, dark mode and installable PWA shell.
- [x] One-off and recurring chores, rotations, swaps and completion history.
- [x] Purchases and monthly bills; selected participants; exact equal, percentage and fixed splits.
- [x] Partial repayments with separate sent, confirmed and rejected states.
- [x] Private receipts, household export and audit history.
- [x] Shared shopping list with editing and checked-item clearing.
- [x] Dashboard derived from real records; opt-in daily due reminders.
- [x] Domain and HTTP integration tests; CI; Docker templates and backup helper.

- [x] Shared fund, house rules, absences and profile pictures.
- [x] Four interface languages.
- [x] Configurable email and Web Push reminders with separate schedules.
- [x] Queued check-offs, preserved drafts, warnings before discarding a form and readable connection errors.
- [x] Undo a completed chore, withdraw or confirm a whole repayment at once, editable recurring bills, two-week default due date, and Back closes dialogs.
- [x] Calmer Home and Payments: earliest deadline first, “To settle” and “History”, and two columns on a computer.
- [x] Read the shopping list without a connection, quicker start, sign-in that lasts while you use Home, and smaller receipt photos.

## Next
- [ ] Undo completed chores and withdraw a payment marked as sent.
- [ ] Confirm one combined payment with one tap.
- [ ] Default due dates for new purchases; recurring bills that are easy to find and edit.
- [ ] Clearer Payments, Home and Household screens.

## Operations and follow-up
- [ ] Residents review workflows on their own phones using user-initiated accounts.
- [x] Approved live Gmail smoke test: verification, revised invitation, password reset and due reminder reached the Inbox; single-use links and reset session invalidation passed.
- [ ] Language review of Nynorsk and Northern Sámi.
- [ ] Add account and household deletion with agreed handling of shared history.
- [ ] Extend monitoring and abuse controls before public promotion at scale.
- [ ] Keep a backup outside the server and test recovery from it.

## Later, only if useful
Offline editing with conflict resolution, furniture ownership, calendar, buffer ledger, maintenance and move-out. Prioritize these from resident feedback.

Physical iPhone installation and push delivery still need checking on a real device. See [SAFARI.md](SAFARI.md).
