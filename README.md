# Quick Play Club

Small games at quickplayclub.com. Only `public/` is published; no build step.

| Path | What |
|---|---|
| `public/` | Homepage |
| `public/photocopier/` | Human Photocopier |
| `test/` | Game rule checks: `node test/test.js` |

Players are guests: everything is saved in their browser. No accounts, tracking or server yet.
Never commit secrets or customer data.

## Local preview with the database
`npm install`, `vercel env pull .env.local`, put `ADMIN_PASSWORD=...` (12+ characters) in `.env.admin.local`, then `npm run dev`. The preview uses the `dev` schema, so it does not touch live data. Review entries at `/admin/`.
Before going live, set `ADMIN_PASSWORD` in Vercel (Production).
