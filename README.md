# Mirror Studio

Next.js frontend + standalone Sanity Studio, migrated from a Webflow export.

## Structure

- `web/` — Next.js App Router site (deploy to Vercel, root directory `web`)
- `studio/` — Sanity Studio (`sanity deploy`)
- `content/webflow/` — original Webflow CMS CSV exports
- `scripts/import-webflow.mjs` — one-shot CMS import (HTML → Portable Text, CDN images → Sanity assets)

## Setup

1. Create a Sanity project and copy IDs into `.env` / `web/.env.local` / `studio/.env` (see `.env.example`).
2. Create an API token with write access for import, and a read token for the site.
3. Install deps:

```bash
npm install --prefix web
npm install --prefix studio
```

4. Import CMS content:

```bash
npm run import
```

5. Run locally:

```bash
npm run dev      # http://localhost:3000
npm run studio   # http://localhost:3333
```

## Deploy

- **Vercel**: import the GitHub repo, set root directory to `web`, add the `NEXT_PUBLIC_SANITY_*` and `SANITY_API_READ_TOKEN` env vars, add the Vercel URL to Sanity CORS.
- **Studio**: `npm run studio:deploy` (hosts at Sanity).

## Routes

| Path | Source |
|---|---|
| `/` | home |
| `/about` `/protocol` `/contact` | static Webflow pages |
| `/work` `/work/[slug]` | projects CMS |
| `/signal` `/signal/[slug]` | posts CMS |
| `/services/[slug]` | services CMS |
| `/legal/[slug]` | legal CMS |

Forms are left as Webflow markup without a backend (follow-up).
