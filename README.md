# Mirror Studio

Next.js frontend + standalone Sanity Studio, migrated from a Webflow export.

## Structure

- `web/` — Next.js App Router site (deploy to Vercel, root directory `web`)
- `studio/` — Sanity Studio (`sanity deploy`)
- `content/webflow/` — original Webflow CMS CSV exports
- `scripts/import-webflow.mjs` — one-shot CMS import (HTML → Portable Text, CDN images → Sanity assets)

## Setup

1. Create a Sanity project and an API token with write access (import) and a read token (site).
2. Create these env files (never commit them; they are git-ignored):

   | File | Variables |
   |---|---|
   | `.env` (import script) | `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET=production`, `SANITY_API_WRITE_TOKEN` |
   | `web/.env.local` | `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET=production`, `NEXT_PUBLIC_SANITY_API_VERSION=2025-10-07`, `NEXT_PUBLIC_SANITY_STUDIO_URL=https://mirror-studio.sanity.studio`, `SANITY_API_READ_TOKEN` |
   | `studio/.env` | `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET=production` |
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
