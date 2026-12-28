# Roadmap

## Implemented in the first release
- [x] Public registration, verified email, password reset and secure cookie sessions.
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

## Release follow-up
- [ ] Residents review workflows on their own phones using user-initiated accounts.
- [x] Approved live Gmail smoke test: verification, revised invitation, password reset and due reminder reached the Inbox; single-use links and reset session invalidation passed.
- [ ] Review whether the English interface and role capabilities suit the residents.
- [ ] Add account and household deletion with agreed handling of shared history.
- [ ] Extend monitoring and abuse controls before public promotion at scale.
- [ ] Verify that VM backups cover Home's volume and test off-server recovery.

## Later, only if useful
Offline editing with conflict resolution, furniture ownership, calendar, maintenance and move-out. Prioritize these from resident feedback.

## Notification release

Configurable daily email and encrypted Web Push reminders are implemented with per-device consent, category/lead-time/local-time preferences, generic previews, bounded retries and opt-out cleanup. Physical iPhone installation/delivery verification remains open. See SAFARI.md and AI_HANDOFF.md.

## December 2026

- [x] Shared fund, house rules, turn-based and least-busy rotation, away periods, one payment per person and event push.
- [x] Swiping, bottom sheets and colour graphics on phones.
- [ ] Check swiping, push, badge and Vipps on a physical iPhone.
