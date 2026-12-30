# Privacy and terms

The public pages are `frontend/personvern.html` and `frontend/vilkar.html`, served at `/personvern` and `/vilkar`. They describe the installation at home.robfin.no and name its operator. **If you host Home yourself, write your own.**

Everything on those pages must be true. When you change what Home stores, who receives it or how long it is kept, update the page and its date in the same commit. `tests/legal.test.mjs` compares some retention times with the code. Tell people about important changes before they apply.

## Record of processing (GDPR article 30)

Controller: Robin Finnestad, kontakt@robfin.no. No data protection officer.

| Activity | People | Data | Basis (article 6) | Recipients | Kept |
| --- | --- | --- | --- | --- | --- |
| Accounts | Users | Name, email, password hash, language, settings, optional Vipps number and picture | 1 b | Household | Until erased on request |
| Household records | Members, people mentioned | Chores, expenses, repayments, receipts, funds, shopping, rules, absences | 1 b; 1 f for people without an account | Household | Until erased on request |
| Activity log | Members | Person, action, time | 1 f | Household | As long as the household |
| Invitations | Invited people | Email address, state | 1 f | Owner and admins, Resend | 90 days after expiry |
| Email and push | Users | Address, content while pending, delivery state | 1 b | Resend (USA); Apple, Google, Mozilla or Microsoft | Content until sent, state 30 days |
| Proxy logs | Visitors | IP address, time, path, browser | 1 f | None | About 5 weeks, errors about 11 |
| Backups | All | Copy of everything above | 1 f | None | 30 days; whole server, the two newest |

Transfer to the USA: Resend, under the Data Privacy Framework and the EU standard contractual clauses in its data processing agreement.

Security: HTTPS, scrypt passwords, hashed session and link tokens, server-side household checks, containers without extra privileges, private backups.

Legitimate interest: shared accounts must be traceable, invitations need an address, and a service on the open internet needs logs and backups. The data is limited, visible to the people it concerns, never used for marketing, and people can object.

## When someone asks about their data

Answer within one month. Check that the request comes from the address on the account, or ask for a confirmation sent from it.

- **Access or a copy:** give the account data, household records about the person and the information on `/personvern`. Remove other people's data where it would harm them.
- **Erasure:** back up first. Settle or hand over open items, then remove memberships, sessions, tokens, push subscriptions, picture, absences, email rows and invitation rows. Shared expenses stay, but the user row is replaced with "Tidligere medlem" and a random address that cannot receive email; clear the password, Vipps number and settings. Check notes and receipts for the name. Delete email about the person in Resend.
- **After a restore from backup:** repeat erasures done since that backup. Keep a private list of internal user IDs for this, never names in Git.

Copies made for updates and trials contain real data. Delete them as soon as the update has proved itself.

## If data leaks

1. Stop the leak and keep the logs.
2. Write down what happened, whose data, the consequences and what was done. This is required for every breach.
3. Report it to Datatilsynet within 72 hours of finding out, unless a risk to people is unlikely.
4. Tell the people concerned without delay when the risk to them is high.
