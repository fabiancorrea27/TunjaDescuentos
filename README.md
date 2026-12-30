# MordisCO

A public directory of the food deals that restaurants across Colombian cities (Tunja, Bogotá and Medellín) post every day on Instagram — collected in one place, organized by what is still valid today.

![The home page: offers valid today, ordered by how close they are to expiring](docs/screenshots/home-desktop.png)

| Offers | Submit | Restaurants |
|---|---|---|
| ![An offer page on a phone](docs/screenshots/offer-mobile.png) | ![The public submission form on a phone](docs/screenshots/submit-mobile.png) | ![The restaurant directory](docs/screenshots/restaurants-desktop.png) |

## The problem

A deal in Tunja lives for a few hours in an Instagram story, or gets buried under the next three posts. Nobody who is deciding where to eat scrolls through twenty restaurant accounts to find out what is on offer tonight, and the restaurant loses reach exactly when it matters. MordisCO applies the same idea across Colombian cities, one scoped catalogue per city.

## What it does

- Lists the offers that are valid today, ordered by how close they are to expiring, in each active city (`/tunja`, `/bogota`, `/medellin`).
- Filters by category (burgers, fast food, coffee, etc.) and by zone of the city.
- Lets an admin curate cities, zones and neighbourhoods from `/admin/ubicaciones`; locations are archived instead of deleted.
- Gives each restaurant a page with its active offers and how to reach it.
- Links every offer to the original post, so the source is one click away.
- Expires offers on its own: a two-for-one that ended on Sunday stops showing on Monday.
- Accepts offers submitted by restaurants through a city-scoped public form, which goes through moderation before publishing.

## Running it

Prerequisites: Node 20 or newer, Docker (for the database), and — only for the scraper — Python 3.

```powershell
npm install
Copy-Item .env.example .env          # generate the two secrets it asks for
npm run stack                        # database, migrations, seed, dev server
```

`npm run stack` brings up Postgres from `compose.yml`, applies the migrations, seeds the sample catalogue and the single admin account, and starts `next dev` on port 3000. If port 3000 is already taken it says so and stops rather than serving the wrong app.

The app refuses to start without four of them: `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `BETTER_AUTH_SECRET` and `INGEST_TOKEN`. Each is documented in `.env.example`, and the two secrets have a generator command in the comment above them — `src/lib/env.ts` validates the whole set at startup and names the missing one instead of failing later. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are read by `npm run db:admin`, which creates the single admin account and leaves the password untouched if the account already exists. `npm run db:admin:password` rotates that existing admin password instead, which is the recovery path when it is forgotten. `NEXT_PUBLIC_SENTRY_DSN` is optional: with no value the SDK stays silent, which is what a local checkout wants. `DIRECT_URL` is optional locally and in CI, where Prisma CLI/Migrate falls back to `DATABASE_URL`; in Vercel Production and Preview it points at Neon's direct endpoint for migrations while the app keeps the pooled `DATABASE_URL`.

To write data from the scraper instead of the seed, see the
[`InstagramScraper`](https://github.com/fabiancorrea27/InstagramScraper)
repository: it is private, it runs on the PC, and it delivers to
`POST /api/ingest`. The panel is at `/admin`, with the credentials from `.env`.

Both the database and the e2e suites bring up their own throwaway container, so none of the commands below touch the database you are working in.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React 19) |
| Language | TypeScript, strict |
| Styling | Tailwind CSS 4, shadcn/ui |
| Database | PostgreSQL on Neon |
| ORM | Prisma 7 |
| Auth | Better Auth (single admin; the proxy guards the pages, each server action re-checks the session) |
| Validation | Zod 4, one schema per boundary: ingest, form, env |
| Errors | Sentry for production, plus one JSON log line per event |
| Capture | Python scraper in its own private repository, run from a residential IP ([`InstagramScraper`](https://github.com/fabiancorrea27/InstagramScraper)) |
| Hosting | Vercel |

## How it flows

```
Instagram ──▶ scraper (Python)  ──POST /api/ingest──▶  ┐
                                                       ├──▶ Postgres ──▶ moderation ──▶ public pages
public form ──▶ server action ───────────────────────▶  ┘
```

Neither way in publishes anything. Both write with `moderation: "pending"`, and only an authenticated admin approving an offer makes it visible. That is the control that keeps garbage out of the public catalogue — the validation on each route only keeps the queue readable.

## Migrations

Migrations live in `prisma/migrations` and are applied with `prisma migrate deploy`. They are never generated against a database somebody is using.

**`npm run build` applies them.** The build script is `prisma migrate deploy && next build`, so every Vercel deploy migrates the database it is deploying against before serving a single request. That closes the gap that let a preview run for hours against a schema six migrations behind: the app imported, the pages answered `200`, and every database read failed with `P2022` behind an error screen. `prisma migrate deploy` is a no-op when there is nothing pending. `prisma.config.ts` reads `DIRECT_URL` first for CLI/Migrate and falls back to `DATABASE_URL` when it is unset, so local, CI and tests keep one URL while Vercel can give migrations Neon's direct endpoint and the app the pooled one (`src/lib/db.ts` still uses `DATABASE_URL`). Migrations use `pg_advisory_lock`, which Neon supports.

Before a migration reaches the main database, rehearse it on a Neon branch:

```powershell
$env:DATABASE_URL = "postgresql://<user>:<password>@<branch-host>.neon.tech/ofertas?sslmode=require"
npm run db:migrate
```

Then confirm the migrations still describe `prisma/schema.prisma`. `db:drift` compares the live schema against the datamodel and exits 2 when a change in the schema has no migration behind it:

```powershell
npm run db:drift
```

Only when both steps are clean, point `DATABASE_URL` at the main branch and run `npm run db:migrate` again. CI runs `db:drift` on every push, so a model edited without its migration fails the pull request instead of the deploy.

## Tests

`npm test` runs the unit suite (business rules, validation, SEO builders) with no Docker and no network.

`npm run test:db` is the database suite: it brings up `db-test` on port 5434, applies the migrations, and checks the parts that only exist once there is a real Postgres behind them — the `moderation: "approved"` filter, the upsert keyed on `shortcode`, the unique index, and that running the seed twice changes nothing and never undoes a decision made in the panel. Its files live in `tests/database` and are excluded from `npm test` so the default run stays a couple of seconds and does not need Docker.

`npm run test:e2e` drives the flows a person actually walks through — see, filter, the week, the restaurant directory and its detail pages, submit, approve, correct, withdraw and restore, and the audit history — in Chromium. It builds the app against `db-test` on port 3100, seeds its own data, and reseeds between tests, so it never touches the development database. Real dates, not fixed ones: the fixture used in the earlier suites goes stale on its own, and a test that fails in four weeks teaches nothing.

`npm run validate:jsonld <base-url> [paths…]` sends the JSON-LD each page serves to schema.org's validator. It is a script rather than a test because it needs the network, and it is meant to run against a deployment: Google's Rich Results tool cannot reach a local server, so that check only means something once the site is live.

`npm run test:a11y` runs Lighthouse CI against the six public pages, three runs each, and fails below **100 on accessibility** and **90 on performance**. The thresholds differ on purpose: accessibility is deterministic, so it can afford no margin, while performance varies with the machine and a perfect score there would fail on noise rather than on a regression. The measured baseline is 100/100 on both, desktop and mobile, with `total-blocking-time` scoring 0.99 — one point under a perfect performance score, which is why a 100 performance gate would be brittle. It needs a built app and a seeded database on port 3100, exactly like the e2e suite.

## Continuous integration

`.github/workflows/ci.yml` runs on every push and every pull request against `develop` or `main`, in three parallel jobs: lint, typecheck, unit tests and build; the database suite against a real Postgres; and the Playwright flows. The last two bring up their own `db-test`, so the runner needs nothing beyond Docker.

The database and e2e suites are separate jobs because `npm test` skips them by design — that is what keeps the default run Docker-free. Left out of CI they would never run anywhere.

A red check blocks the merge: `main` and `develop` require the `All checks passed` status, and `develop` also requires a pull request. That job depends on the other three and fails if any of them fails or is cancelled, so adding a job later does not mean editing the ruleset again. Neither ruleset has bypass actors.

Branch protection is a paid feature on private repositories, which is why this one is public.

## Dependency updates

`.github/dependabot.yml` opens one grouped PR per week for patch and minor bumps, across npm, pip (the scraper) and the GitHub Actions themselves. Every major is ignored on purpose and handled by hand: `npm outdated` currently reports `prisma` 8.0.0-rc.40 and `typescript` 7 as "latest", and neither is something to merge because a bot proposed it. Prisma 8 is a release candidate whose CLI no longer reads `schema.prisma`, and the project pins `prisma@^7` for exactly that reason.

Grouping matters more than it looks: without it, four patch bumps across a monorepo-ish dependency tree arrive as four PRs that each run the full CI — database suite, Playwright and Lighthouse — for one line of change.

## Security headers

`next.config.ts` sends a `Content-Security-Policy` and four hardening headers on every path, from `src/lib/security-headers.ts`: `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`.

The CSP allows scripts from no origin but this one, which blocks a third-party `<script src>` — verified in a browser, not assumed. What it does not do is stop a same-origin XSS payload: that needs a nonce or hashes, and both are ruled out here. A nonce requires dynamic rendering on every request, and the app builds with `cacheComponents` and `partialPrefetching` (PPR), which Next documents as incompatible with nonces because the prerendered shell has no request to carry one. So `'unsafe-inline'` stays in `script-src`, and it is there for Next's own inline scripts: removing it blocks the Turbopack bootstrap and the RSC stream, which stops the page from hydrating — measured at 3 to 11 CSP violations per route. `connect-src` allows Sentry's ingest hosts, including the US-region `ingest.us.sentry.io` host, and nothing else, or browser error reporting would go quiet the moment this shipped.

`X-Frame-Options` is deliberately absent; `frame-ancestors 'none'` supersedes it. `Strict-Transport-Security` includes subdomains, so any subdomain that only speaks HTTP becomes unreachable for the browser's two-year window — that is the one header to check before pointing a new host at production.

## Production errors

`@sentry/nextjs` reports server, edge and browser errors through `instrumentation.ts` and its three `sentry.*.config.ts` files. `next.config.ts` wraps the app with `withSentryConfig` when `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` are set: Turbopack then uploads source maps after a production build and creates a Sentry release. The release name is `SENTRY_RELEASE` when set, otherwise Vercel's `VERCEL_GIT_COMMIT_SHA`, otherwise `local`; it is injected into every runtime's `Sentry.init` so issues show the deployed commit. Without the token (local checkouts, tests and CI), the wrapper is skipped and the build remains plain `next build`; a failed upload logs a warning instead of failing the deploy.

Set `NEXT_PUBLIC_SENTRY_DSN` in production. It is optional everywhere else: with no DSN the SDK stays silent and nothing is sent, so a local checkout and every test need nothing extra. The public prefix is deliberate — a DSN is a write-only key that ships in the browser bundle by design, which is what makes the one variable enough for all three runtimes. Set `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` (an Organization Auth Token from Sentry's settings) in Vercel for Production and Preview, never in the repository; that is what enables source-map uploads and readable stack traces. `SENTRY_RELEASE` is optional.

`src/lib/log.ts` writes one JSON line per event, and every place that catches an error reports both there and to Sentry: `ingest.*` in `POST /api/ingest`, plus `submission.failed`, `sign_in.failed`, `offer_edit.failed`, `offer_read.failed`, `admin_session_check.failed` and `detail_existence_check.failed`. Each carries the status or id that makes it findable, and the error goes through `errorFields`, which keeps the name, the code and the message.

That helper exists because of how errors serialize: `message` and `stack` are not enumerable, so `JSON.stringify(new Error("x"))` is `{}`, and passing the whole object logs nothing useful. Picking the three fields by hand keeps `P1001` and friends, which is what makes a Prisma failure findable.

A Prisma message is sanitized before it is logged. Prisma prefixes the cause with a quote of the source file it failed in, and those quoted lines carry whatever the call site held — an email, a submitted offer. Only the last line survives, so a duplicate key logs `Unique constraint failed on the constraint: user_email_key` and never the value that caused it. The rest stays in Sentry's stack trace, where it can be read but not scraped out of a log line. Neither the ingest token nor the bearer header is ever logged.

## Search and indexing

`/robots.txt` (from `src/app/robots.ts`) allows every public path and only blocks `/admin` and `/api`; it points at `/sitemap.xml`. The sitemap lists the global landing, legal pages, each active city with its city-scoped pages, approved restaurants and current offers. Canonical tags, JSON-LD, `robots.txt` and the sitemap all use `NEXT_PUBLIC_SITE_URL`, so it must be the deployed origin — for the current project, `https://tunjadescuentos-pi.vercel.app/` — never `localhost` in production. `VERCEL_ENV=production` makes `src/lib/env.ts` reject an `http://` origin. Legacy flat URLs redirect with `301` to `/tunja/...`. Restaurant and offer pages never invent phone numbers, street addresses, opening hours or photos: the database does not hold those fields.

Google Search Console verification uses the HTML-tag method: create the URL-prefix property for the deployed origin, copy the token from the HTML-tag step, set `GOOGLE_SITE_VERIFICATION` in Vercel for Production and Preview (see `.env.example`), and redeploy so `src/app/layout.tsx` renders the meta tag. Then submit `https://<origin>/sitemap.xml` in Search Console and use URL inspection → Request indexing for the home page and the main restaurant/offer pages.

A Google Business Profile is separate from Search Console. It only applies if MordisCO is an eligible real local business with a physical address or service area; do not create one with invented address, hours, phone or photos. The restaurants in the directory have their own profiles, completed by their owners. Google AI Overviews/AI Mode have no separate submission form or `llms.txt` switch: they cite pages from the same index, so clear titles, unique useful content, freshness and external links/mentions are what improve the chance of appearing.

## Attribution

Every offer belongs to the restaurant that published it. The directory does not rewrite captions into new promotions and does not claim authorship of the content; it indexes, orders and links back to the original post. A restaurant that wants its offers removed from the directory can ask and they will be taken down.
