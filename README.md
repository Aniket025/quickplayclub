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
`npm install`, `vercel env pull .env.local`, then `npm run dev`. The preview uses the `dev` schema, so it does not touch live data.

## Reviewing what people send
`npm run review`, then open http://localhost:4180. It runs only on your Mac and reads the **live** entries. It is deliberately not part of the website.
