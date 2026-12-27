# Zomato Lite · Restaurant reviews

> Honest reviews that help a diner judge one restaurant quickly, and add their own in under a minute.

A clean, modern, mobile-first two-screen app built from the PRD in `Zomato Lite PRD (sample).docx`.
- **Screen 1 (Home):** fixed 3-column grid (no horizontal scroll) of 5 Bengaluru restaurant cards with illustrated food image, name, rating (or "New"), cuisine type, estimated delivery time, and the latest review quote; area, sort ("Best rated") and "Rated 4 and up" filters above the grid.
- **Screen 2 (Restaurant page):** hero image, name, rating and back button, then **Menu** (open by default, food items with image, description and price) and **Reviews** (customer reviews with name, stars, comment and date, plus the "Write a review" form).

No sign-in, no ordering, no payments, no AI summaries — reviewer-picked tags power the summary.

**Live:** https://zomato-lite-one-ashen.vercel.app (also https://zomato-lite-jbbhagyashree-3180.vercel.app)

---

## What's built (mapped to the PRD)

| Priority | Feature | Implementation |
| --- | --- | --- |
| P0 | Rating summary | Average to 1 decimal, visible review count, 5→1 star breakdown, plain note when fewer than 5 reviews |
| P0 | Likes and dislikes | Top 3 like and dislike tags with mention counts; tags appear only when ≥2 visible reviews mention them |
| P0 | Review list | Newest first, dates (with relative age), empty state, "Load more" pagination |
| P0 | Write a review | Visible CTA, display name only, required 1–5 stars, optional like/dislike tags, 10–500 chars with live counter, errors keep typed text, summary + list refresh immediately |
| P0 | Junk filter | Rejects text <10 chars, exact duplicate text for the same restaurant, and >3 posts per device per UTC day (429) |
| P0 | Report review | Report with reason; one report per device per review (409 on repeat); auto-hides after 3 reports from distinct devices |
| P1 | Sort and filter | Sort newest / oldest / highest / lowest; filter by star rating or tag |
| P2 | Verified-order badge | `order_id` column and conditional badge included; shown only when an order is matched (never in v1) |
| Added | Restaurant list & hero | Five Bengaluru restaurants with cover image, cuisine, rating and estimated delivery time; hero image + back button on the restaurant page |
| Added | Menu tab | Food items with image, name, short description, price, veg/non-veg mark and category (display only, no ordering); open by default |
| Added | Review form in Reviews tab | "Write a review" CTA and form exist only inside the restaurant page's Reviews tab |

Every write passes the junk check before saving. Summary is computed from `visible` reviews only — there is no summary table.

## Stack

- **Frontend:** static HTML + CSS + vanilla JS (no framework or build step → fast first paint on mobile)
- **API:** Vercel Serverless Functions (`api/`), five services in `lib/services/` sharing one database
- **Database:** Neon Postgres (`@neondatabase/serverless` HTTP driver), schema in `db/schema.sql`
- **Host:** Vercel

## API

All routes accept a random `X-Device-Key` header (8–128 chars) generated and stored in the browser; it enforces the daily post limit and one report per device per review.

| Method | Route | Response |
| --- | --- | --- |
| GET | `/api/restaurants` | `{ restaurants: [{ id, name, area, cuisine, delivery_minutes, image_url, summary }] }` |
| GET | `/restaurants/{id}` | `{ id, name, area, cuisine, delivery_minutes, image_url }` |
| GET | `/restaurants/{id}/dishes` | `{ dishes: [{ id, name, description, price, is_veg, category, image_url }] }` |
| GET | `/restaurants/{id}/summary` | `{ average, count, star_breakdown, top_likes, top_dislikes }` |
| GET | `/restaurants/{id}/reviews?limit=&offset=&sort=&stars=&tag=` | `{ reviews, has_more, next_offset }` |
| POST | `/restaurants/{id}/reviews` | `201 { id, ... }`; `400` invalid or duplicate; `429` daily limit |
| POST | `/reviews/{id}/reports` | `201 { id, review_id, report_count, hidden }`; `409` same device already reported |
| GET/POST | `/api/moderation` | Moderator queue / set review status (requires `X-Moderator-Token`) |

Routes: `/` shows the home restaurant list, `/r/{id}` opens that restaurant's page (Menu tab by default), and back returns to `/`. `/moderation` is the token-guarded moderator queue.

## Key logic

- `average` = mean of visible review stars, rounded to 1 decimal.
- A tag appears in the summary once ≥2 visible reviews mention it; top 3 per sentiment.
- Reject reviews under 10 characters, exact duplicates (normalized whitespace/case) and more than 3 posts per device per day.
- Hide a review after 3 reports from different devices until a moderator restores it.

## Run locally

```bash
cp .env.example .env      # fill in DATABASE_URL
npm install
npm run db:init           # applies db/schema.sql + db/seed.sql (idempotent)
npm run dev               # Vercel dev server on http://localhost:3000
npm test                  # unit tests for validation and summary logic
```

`db/seed.sql` adds 5 Bengaluru restaurants (Nagarjuna, Vidyarthi Bhavan, Toit, Truffles, Karavalli), each with 4 menu items and its own sample reviews. Sample reviews are demo data, not verified diner visits.

## Environment variables

| Variable | Used for |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection (server-side only) |
| `MODERATOR_TOKEN` | Guards `/api/moderation` and `/moderation.html` (optional) |
| `VERCEL_TOKEN`, `VERCEL_PROJECT` | Deployment tooling (local `.env`, never committed) |
| `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO` | Pushing source (local `.env`, never committed) |

`.env` is git-ignored. Set `DATABASE_URL` and `MODERATOR_TOKEN` as Vercel project environment variables too.

## Deploy

```bash
vercel --prod --yes --token=$VERCEL_TOKEN
```

The Vercel project uses the repo root with no build command; `vercel.json` maps PRD routes (`/restaurants/...`, `/reviews/...`, `/r/:id`, `/moderation`) to the static page and serverless functions. Project-level SSO protection is set to `null` so shared restaurant links open publicly.

## Known limitations (v1)

- No sign-in: posting is fast, but fake reviews are easier (mitigated by junk checks and reports).
- Reviewer-picked tags can miss points that only appear in the comment text.
- Reviews publish before moderation, so junk can briefly appear until reports hide it.
- No edit/delete, ordering, payments, verified-order matching, or owner replies.
