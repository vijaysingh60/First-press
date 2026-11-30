# FirstPress

Marketing, advertising and startup news, with a pipeline that picks up stories, drafts them with Claude,
publishes them (by an editor, or on its own via autopilot), generates branded social images, and posts every
story to Instagram, Facebook, LinkedIn and X.

## Quick start

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD, CRON_SECRET, ANTHROPIC_API_KEY
npm run db:push              # create the local SQLite database in ./data
npm run seed                 # optional: 6 fictional sample stories (remove with: npm run seed -- clear)
npm run dev                  # http://localhost:3000, editor desk at /admin
npm run ingest               # pick up news and draft up to 10 stories (or: npm run ingest -- 25)
```

Without `ANTHROPIC_API_KEY` the pipeline still runs, but drafts are source excerpts flagged
**needs rewrite** in the queue.

## How a story flows

1. **Pick up** (`src/lib/ingest.ts`): pulls every feed in `src/lib/sources.ts` (items from the last 48h).
2. **Dedupe**: headlines with ≥45% token overlap within 72h are grouped into one story, so five reports of
   the same funding round become one article citing all five sources.
3. **Draft** (`src/lib/draft.ts`): Claude (`claude-opus-5-5`, structured output) writes an original
   headline, standfirst, body, "why it matters", section, story type, tags, social card data and captions,
   and scores relevance 0–100. Below 35 goes to **Low relevance** instead of the queue.
4. **Review** (`/admin`): an editor edits, publishes or rejects.
5. **Autopilot** (`/admin/settings`, off by default): publishes Claude drafts scoring at or above the bar
   (default 75) for the story types you choose, up to a daily limit. Source excerpts and failed drafts always
   wait for an editor.
6. **Publish**: the story appears on the site, RSS, sitemap and Google News sitemap, and is queued for socials.
7. **Post** (`src/lib/social-queue.ts`): one post per network, spaced by a gap (default 30 min) and held during
   quiet hours (default 23:00–07:00 IST). Failures retry up to 3 times; the log is at `/admin/social`, and each
   story's edit page has Post now / Retry / Cancel. Unpublishing a story cancels its queued posts.
8. **Social images** (`/api/social/:slug?format=…[&type=jpg]`): five sizes (4:5, 1:1, OG link, X 16:9, 9:16 story)
   and five templates picked from the story type (funding, people, quote, campaign, news). Captions for
   LinkedIn, X and Instagram are on the edit page with copy buttons.

Founders can also send news through `/submit`; submissions enter the same queue.

## Connecting social accounts

Set the env vars below (see `.env.example`); `/admin/settings` shows which networks are connected.
`SOCIAL_DRY_RUN=1` runs the whole flow and renders every card without calling any network (on in the
local `.env.local`).

| Network | What it posts | Env vars |
|---|---|---|
| Instagram | 4:5 card (JPEG) + Instagram caption | `META_PAGE_ACCESS_TOKEN`, `INSTAGRAM_ACCOUNT_ID` |
| Facebook Page | Link post (Facebook shows the story's link card) | `META_PAGE_ACCESS_TOKEN`, `FACEBOOK_PAGE_ID` |
| LinkedIn page | Article post with the link card as thumbnail | `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_ORGANIZATION_ID` |
| X | 16:9 card + caption + link | `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET` |

- **Meta:** a Meta developer app with Facebook Login, an Instagram professional account linked to the
  Facebook Page, and a Page access token (permissions `instagram_basic`, `instagram_content_publish`,
  `pages_manage_posts`, `pages_read_engagement`). A Page token made from a long-lived user token doesn't
  expire. Instagram downloads the image from your site, so it only works once the site is on a public URL.
  Instagram allows about 50–100 API posts per 24 hours.
- **LinkedIn:** an app with the Community Management API approved, a page admin's token with
  `w_organization_social`. Tokens last 60 days, so renew them on a calendar reminder.
- **X:** paid per use. A post containing a link costs about $0.20, so 20 stories a day is about $120/month.

## Deploying (Vercel + Turso)

1. Add the Turso integration to the Vercel project (Storage tab). It sets `TURSO_DATABASE_URL` and
   `TURSO_AUTH_TOKEN`; the app finds them even with a custom prefix. `DATABASE_URL` /
   `DATABASE_AUTH_TOKEN` work too.
2. Every deploy runs `npm run vercel-build`, which applies the SQL migrations in `drizzle/` before
   building, so the tables are created on the first deploy. After changing `src/db/schema.ts`, run
   `npx drizzle-kit generate` and commit the new migration file.
3. Set `ADMIN_PASSWORD`, `CRON_SECRET`, `ANTHROPIC_API_KEY` and `NEXT_PUBLIC_SITE_URL` in Vercel.
4. `vercel.json` schedules `/api/cron/ingest` every 15 minutes (needs a Vercel Pro plan; Hobby allows
   daily crons only).

## Project map

| Path | What it is |
|---|---|
| `src/db/schema.ts` | Tables: feed_items, articles, tags, article_tags |
| `src/lib/sources.ts` | The feeds FirstPress watches |
| `src/lib/ingest.ts` | Pickup + dedupe |
| `src/lib/draft.ts` | Claude drafting prompt and schema |
| `src/components/social-card.tsx` | Social image templates |
| `src/app/(site)` | Public site |
| `src/app/admin` | Editor desk |
| `src/lib/publish.ts` | Publishing and autopilot |
| `src/lib/social-queue.ts` | Social post scheduling, posting, retries |
| `src/lib/social-networks/` | Instagram, Facebook, LinkedIn and X posters |
| `src/app/api/cron/ingest` | Scheduled run: pickup, drafts, autopilot, due posts |

## Before launch

- Replace the single shared editor password with real accounts.
- Add rate limiting and a CAPTCHA to `/submit`.
- Test each social account with one real post before turning autopilot on.
- Newsletter and funding tracker (rest of Phase 2).
- Turn on Next.js Cache Components (`use cache` + `cacheTag` on article queries) once traffic grows.
