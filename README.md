# MordisCO

MordisCO collects the food deals that restaurants post on Instagram in Colombian cities and shows what is still valid today. Current cities: Tunja, Bogotá and Medellín.

Deals disappear fast in stories or get buried under the next posts. Nobody wants to scroll through twenty accounts to find dinner, and restaurants lose reach when it matters. MordisCO keeps one catalog per city and links every offer back to its source.

## Quick start

Prerequisites: Node 20+, Docker. Python 3 is only needed for the scraper.

1. Install dependencies: `npm install`
2. Create the env file: `Copy-Item .env.example .env`, then generate the two secrets noted in the file.
3. Start the local stack: `npm run stack`

`npm run stack` starts Postgres from `compose.yml`, applies migrations, seeds the sample catalog and the single admin account, and runs `next dev` on port 3000. If port 3000 is busy, it stops and tells you instead of serving the wrong app.

## What it does

- Opens on a city picker (`/`). Each active city (`/tunja`, `/bogota`, `/medellin`) lists offers valid today, sorted by how soon they expire.
- Shows offers that start in the next seven days on `/proximas-ofertas`, grouped by start date.
- Filters by category and zone, paginates long offer lists, and gives every restaurant a page with its active offers and how to reach it.
- Lets admins curate cities, zones and neighbourhoods in `/admin/ubicaciones`. Locations are archived, never deleted.
- Links every offer to the original Instagram post and expires it automatically. A 2x1 that ends on Sunday disappears on Monday.
- Accepts offers through `/enviar` and restaurant suggestions through `/agregar-restaurante`. Both are city-scoped and go through moderation first.

![The Tunja offer page: offers valid today, ordered by how close they are to expiring](docs/screenshots/home-desktop.png)

| Offers | Submit | Restaurants |
|---|---|---|
| ![An offer page on a phone](docs/screenshots/offer-mobile.png) | ![The public submission form on a phone](docs/screenshots/submit-mobile.png) | ![The restaurant directory](docs/screenshots/restaurants-desktop.png) |

## Configuration

`.env.example` documents every variable. `src/lib/env.ts` validates the required ones at startup and names what is missing.

**Required:**

- `DATABASE_URL`: Postgres connection for the app.
- `NEXT_PUBLIC_SITE_URL`: public origin used by metadata, JSON-LD, robots and sitemap.
- `BETTER_AUTH_SECRET` and `INGEST_TOKEN`: generate both with the commands in `.env.example`.

**Optional:**

- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: read by `npm run db:admin` when creating the single admin account. Existing passwords are left untouched. Use `npm run db:admin:password` to rotate a forgotten password.
- `NEXT_PUBLIC_SENTRY_DSN`: required in production; leave empty locally and in tests so the SDK stays silent.
- `DIRECT_URL`: Prisma CLI/Migrate preference for Neon's direct endpoint. Locally and in CI it falls back to `DATABASE_URL`. In Vercel Production and Preview it points to the direct endpoint, while the app keeps using `DATABASE_URL` (pooled in Production).

The panel lives at `/admin` and uses the admin credentials from `.env`. To ingest data from the scraper instead of the seed, use the private [`InstagramScraper`](https://github.com/fabiancorrea27/InstagramScraper) repository. It runs on a PC and delivers to `POST /api/ingest`.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React 19) |
| Language | TypeScript, strict |
| Styling | Tailwind CSS 4, custom components and CSS tokens in `src/app/globals.css` |
| Database | PostgreSQL on Neon |
| ORM | Prisma 7 |
| Auth | Better Auth (single admin; proxy guards pages, server actions re-check the session) |
| Validation | Zod 4, one schema per boundary: ingest, form, env |
| Errors | Sentry in production, plus one JSON log line per event |
| Capture | Python scraper in its own private repository ([`InstagramScraper`](https://github.com/fabiancorrea27/InstagramScraper)) |
| Hosting | Vercel |

## How it flows

```text
Instagram ──▶ scraper (Python) ──POST /api/ingest──▶  ┐
                                                       ├──▶ Postgres ──▶ moderation ──▶ public pages
public forms ──▶ server actions ─────────────────────▶  ┘
```

Neither path publishes directly. Both write with `moderation: "pending"`, and only an authenticated admin can approve an offer. Route validation keeps the queue readable; moderation keeps the public catalog clean.

## Migrations

Migrations live in `prisma/migrations` and run with `prisma migrate deploy`. Never generate one against a database in use.

- **Every build migrates first.** `npm run build` runs `prisma migrate deploy && next build`, so a Vercel deploy applies migrations before serving a request. It is a no-op when nothing is pending. This prevents previews from running behind a schema, which used to show `200` pages with `P2022` errors underneath.
- **CLI uses `DIRECT_URL`.** `prisma.config.ts` reads `DIRECT_URL` first and falls back to `DATABASE_URL`. The app runtime in `src/lib/db.ts` always uses `DATABASE_URL`. Migrations need `pg_advisory_lock`, which Neon supports.
- **Neon can be asleep.** The free plan suspends an idle compute after about five minutes. The first connection after a long idle can outlast Prisma Migrate's timeout. Wake the compute or retry the deploy.

### Rehearse a migration

1. Point the CLI at a Neon branch and apply the migration:

   ```powershell
   $env:DATABASE_URL = "postgresql://<user>:<password>@<branch-host>.neon.tech/neondb?sslmode=require"
   $env:DIRECT_URL = $env:DATABASE_URL   # Prisma CLI prefers DIRECT_URL
   npm run db:migrate
   ```

2. Check that migrations still match `prisma/schema.prisma`:

   ```powershell
   npm run db:drift
   ```

   `db:drift` exits `2` when a model change has no migration behind it.

3. If both steps pass, point `DATABASE_URL` (and `DIRECT_URL`, if set) at the main branch and run `npm run db:migrate` again. CI runs `db:drift` after the build, so a missing migration fails the pull request instead of the deploy.

## Tests

- **`npm test`** runs unit tests for business rules, validation and SEO builders. No Docker, no network.
- **`npm run test:db`** starts `db-test` on port 5434 and applies migrations. It covers the `moderation: "approved"` filter, the `shortcode` upsert, unique indexes, city/location admin, rate limiting, restaurant submissions, and the rule that seeding twice never overwrites an admin decision. Files live in `tests/database` and stay out of `npm test`.
- **`npm run test:e2e`** drives real user flows in Chromium: browse, filter, paginate, switch cities, upcoming offers, restaurants, offer/restaurant submissions, approve, edit, withdraw, restore and audit history. It builds against `db-test` on port 3100, seeds data, and reseeds between tests. Fixtures use real dates so they do not silently go stale.
- **`npm run validate:jsonld <base-url> [paths…]`** sends page JSON-LD to schema.org's validator. It needs the network and a deployed site, because Google's Rich Results tool cannot reach localhost.
- **`npm run test:a11y`** runs Lighthouse CI on the ten public URLs in `lighthouserc.json`, three runs each. It fails below **100 accessibility** and **90 performance**. Accessibility is deterministic and gets no margin; performance varies by machine, so 90 avoids noisy failures. Measured baseline is 100/100 on desktop and mobile, with `total-blocking-time` at 0.99. Needs a built, seeded app on port 3100, like e2e.

The database, e2e and Lighthouse jobs start their own throwaway `db-test` container; none of them touch your development database.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `develop`, `main` and `v*` tags, and on pull requests to `develop` or `main`.

- **`checks`**: audit, lint, typecheck, unit tests, build against Postgres, then `db:drift`.
- **`database`**: `npm run test:db` against a real Postgres.
- **`e2e`**: Playwright flows.
- **`lighthouse`**: accessibility and performance checks.

Each database-backed job starts its own `db-test`, so the runner only needs Docker. They stay separate because `npm test` skips them by design to keep the default run fast and Docker-free.

Every merge requires the `All checks passed` status. `develop` also requires a pull request. `main` only accepts pull requests from `release/*` branches, which `all-green` enforces. That job waits on all four test jobs and fails if any fails or is cancelled; adding a job later does not require editing the ruleset. Neither ruleset has bypass actors.

Branch protection is paid on private repositories, which is why this repository is public.

## Dependency updates

`.github/dependabot.yml` opens one grouped PR per week for patch and minor bumps in npm and GitHub Actions. The Python scraper lives in its own repository, so there is no pip entry here.

All major upgrades are ignored by Dependabot and handled by hand. `npm outdated` currently lists `prisma` 8.0.0-rc.40 and `typescript` 7 as latest. Neither is merged automatically. Prisma 8 is a release candidate whose CLI no longer reads `schema.prisma`, so the project pins `prisma@^7`.

Grouping matters: without it, four patch bumps arrive as four PRs, each running the full CI suite for one line of change.

## Security headers

`next.config.ts` applies headers from `src/lib/security-headers.ts` on every route:

- `Content-Security-Policy`
- `Strict-Transport-Security`
- `X-Content-Type-Options`
- `Referrer-Policy`
- `Permissions-Policy`

CSP rules:

- `script-src` allows only this origin, which blocks third-party scripts. Verified in a browser.
- It does **not** stop same-origin XSS. That needs a nonce or hashes, and both are ruled out here.
- A nonce requires dynamic rendering on every request. The app uses `cacheComponents` and `partialPrefetching` (PPR), which Next documents as incompatible with nonces because the prerendered shell has no request to carry one.
- `'unsafe-inline'` stays in `script-src` for Next's inline scripts. Removing it blocks the Turbopack bootstrap and RSC stream, which stops hydration (3 to 11 CSP violations per route).
- `connect-src` allows Sentry ingest hosts, including the US region `ingest.us.sentry.io`, and nothing else.

`X-Frame-Options` is absent on purpose; `frame-ancestors 'none'` supersedes it. HSTS includes subdomains, so any HTTP-only subdomain becomes unreachable for the two-year window. Check that before pointing a new host at production.

## Production errors

**Sentry**

`@sentry/nextjs` reports server, edge and browser errors through `instrumentation.ts` and its three `sentry.*.config.ts` files. When `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` are set, `next.config.ts` wraps the app with `withSentryConfig`: Turbopack uploads source maps and creates a release.

- The release name is `SENTRY_RELEASE` if set, then `VERCEL_GIT_COMMIT_SHA`, then `local`. Every runtime gets it in `Sentry.init`, so issues show the deployed commit.
- Without the token (local, tests, CI), the wrapper is skipped and the build stays plain `next build`. A failed upload logs a warning instead of failing the deploy.
- Set `NEXT_PUBLIC_SENTRY_DSN` in production only. The public prefix is intentional: a DSN is a write-only key that ships in the browser bundle, so one variable covers all three runtimes. With no DSN, the SDK stays silent.
- Set `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` in Vercel for Production and Preview, never in the repo. The token is an Organization Auth Token from Sentry. `SENTRY_RELEASE` is optional.

**Logs**

`src/lib/log.ts` writes one JSON line per event. Every caught error goes there and to Sentry: `ingest.*` in `POST /api/ingest`, plus `submission.failed`, `sign_in.failed`, `offer_edit.failed`, `offer_read.failed`, `admin_session_check.failed` and `detail_existence_check.failed`. Each line carries the status or ID that makes the event findable.

`errorFields` keeps the error name, code and message. This exists because `message` and `stack` are not enumerable: `JSON.stringify(new Error("x"))` produces `{}`. Picking fields by hand preserves `P1001` and other Prisma codes.

Prisma messages are sanitized before logging. Prisma quotes source lines that can contain call-site data such as emails or submitted offers. Only the last line is logged, so a duplicate key becomes `Unique constraint failed on the constraint: user_email_key` without the value. The full error stays in Sentry's stack trace. The ingest token and bearer header are never logged.

## Search and indexing

- `/robots.txt` (from `src/app/robots.ts`) allows public paths, blocks `/admin` and `/api`, and points to `/sitemap.xml`.
- `/sitemap.xml` lists the global landing, legal pages, active cities with their city pages, approved restaurants and current offers.
- Canonical tags, JSON-LD, `robots.txt` and the sitemap all use `NEXT_PUBLIC_SITE_URL`. It must be the deployed origin: `https://mordisco-web.vercel.app` for this project, never `localhost` in production. `VERCEL_ENV=production` makes `src/lib/env.ts` reject an `http://` origin.
- Legacy flat URLs redirect with `301` to `/tunja/...`.
- Offer and restaurant pages never invent phone numbers, street addresses, opening hours or photos. The database does not store them.

### Search Console

1. Create a URL-prefix property for the deployed origin.
2. Copy the token from the HTML-tag step.
3. Set `GOOGLE_SITE_VERIFICATION` in Vercel for Production and Preview, then redeploy so `src/app/layout.tsx` renders the meta tag.
4. Submit `https://<origin>/sitemap.xml` in Search Console. Use URL inspection → Request indexing for the home page and main restaurant/offer pages.

### Google Business and AI search

A Google Business Profile is separate from Search Console. Create one only if MordisCO is an eligible real local business with a physical address or service area. Do not invent an address, hours, phone or photos. Restaurants in the directory own their own profiles.

Google AI Overviews and AI Mode have no separate submission form or `llms.txt` switch. They cite pages from the same index, so clear titles, unique content, freshness and external links matter.

## Attribution

Every offer belongs to the restaurant that published it. MordisCO does not rewrite captions into new promotions or claim authorship. It indexes, orders and links to the original post. A restaurant can ask to have its offers removed, and they will be taken down.
