# Frontend

The Home web app: an installable PWA in plain browser JavaScript, with no framework or build step. The HTTP server in `backend/server.mjs` serves these files from an explicit list, so a new file must be added there and, if the app shell needs it, to `sw.js`.

| File | Responsibility |
| --- | --- |
| `entry.js`, `app.js` | Startup, screens, forms, dialogs and navigation |
| `styles.css` | Design tokens, layout, light and dark themes |
| `sw.js`, `manifest.webmanifest` | App shell cache, push notifications and installation |
| `language.js`, `i18n.js`, `i18next.js` | Language choice and translation (i18next is vendored) |
| `locales/` | One translation file per language, served as `/lang-<code>.json` |
| `images/` | App icons and Vipps images, served from the site root |
| `welcome.*` | Public introduction page |
| `art.js`, `icons.js`, `jar.js`, `pictures.js` | Illustrations, icons and profile pictures |
| `amount.js` | Reads typed amounts; shared with the server |
| `qr.js`, `swipe.js` | Vipps QR codes and swiping between pages |

See [architecture](../docs/ARCHITECTURE.md), [design](../docs/DESIGN.md) and [translating](../docs/TRANSLATING.md).
