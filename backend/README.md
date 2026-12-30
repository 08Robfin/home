# Backend

The Home HTTP server and background worker. Both use Node.js 24 or later, its built-in SQLite driver and no third-party packages.

| File | Responsibility |
| --- | --- |
| `server.mjs` | Static files, authentication, authorization, validation and the household API |
| `worker.mjs` | Monthly bills, reminders, email and push delivery |
| `db.mjs` | SQLite schema and migrations |
| `domain.mjs` | Money allocation, password hashing, dates and tokens |
| `funds.mjs`, `rotation.mjs`, `views.mjs` | Shared fund, chore rotation and derived household data |
| `messages.mjs`, `notify.mjs`, `push.mjs`, `reminders.mjs` | Translated messages, notifications, Web Push and schedules |

Never commit runtime data or credentials. See [architecture](../docs/ARCHITECTURE.md) and [operations](../docs/OPERATIONS.md).
