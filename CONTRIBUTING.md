# Contributing

Home is live and used by real households. Discuss product changes with the maintainer before starting larger work.

1. Open or choose an issue with a clear outcome.
2. Branch from the latest `main`, for example `feature/chore-rotation`, `fix/payment-status` or `docs/operations`.
3. Keep each change focused, and keep unrelated work separate.
4. Run the checks below, then open a pull request targeting `main`. Describe the change and the tests, and add screenshots from demo data for visible changes.
5. The maintainer reviews, merges and decides when to deploy.

```sh
node --test tests/*.test.mjs
node scripts/check-translations.mjs
```

Use Node.js 24 or later. There is nothing to install. Do not add secrets or real household data to the repository. If AI assists, review every diff and run the tests yourself. To help with languages, see [translating](docs/TRANSLATING.md).
