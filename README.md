# Ofertas Tunja

A public directory of the food deals that restaurants in Tunja, Colombia, post every day on Instagram — collected in one place, organized by what is still valid today.

## The problem

A deal in Tunja lives for a few hours in an Instagram story, or gets buried under the next three posts. Nobody who is deciding where to eat scrolls through twenty restaurant accounts to find out what is on offer tonight, and the restaurant loses reach exactly when it matters.

## What it does

- Lists the offers that are valid today, ordered by how close they are to expiring.
- Filters by category (burgers, fast food, coffee, etc.) and by zone of the city.
- Gives each restaurant a page with its active offers and how to reach it.
- Links every offer to the original post, so the source is one click away.
- Expires offers on its own: a two-for-one that ended on Sunday stops showing on Monday.
- Accepts offers submitted by restaurants through a public form, which go through moderation before publishing.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React 19) |
| Language | TypeScript, strict |
| Styling | Tailwind CSS 4, shadcn/ui |
| Database | PostgreSQL on Neon |
| ORM | Prisma 7 |
| Auth | Better Auth (single admin) |
| Hosting | Vercel |

## Migrations

Migrations live in `prisma/migrations` and are applied with `prisma migrate deploy`. They are never generated against a database somebody is using.

Before a migration reaches the main database, rehearse it on a Neon branch:

```powershell
$env:DATABASE_URL = "postgresql://<user>:<password>@<branch-host>.neon.tech/ofertas?sslmode=require"
npm run db:migrate
```

Then confirm the migrations still describe `prisma/schema.prisma`. `db:drift` replays them into the throwaway container on port 5434 (`npm run db:test:up`, `DATABASE_URL_TEST`) and exits 2 when a change in the schema has no migration behind it:

```powershell
npm run db:drift
```

Only when both steps are clean, point `DATABASE_URL` at the main branch and run `npm run db:migrate` again.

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

## Production errors

`@sentry/nextjs` reports server, edge and browser errors through `instrumentation.ts` and its three `sentry.*.config.ts` files. It is wired without `withSentryConfig`: Next 16 builds with Turbopack, which does not wrap route handlers or components, so the SDK hooks into Next's own instrumentation instead. That also means source maps are not uploaded — stack traces come from the minified bundle.

Set `NEXT_PUBLIC_SENTRY_DSN` in production. It is optional everywhere else: with no DSN the SDK stays silent and nothing is sent, so a local checkout and every test need nothing extra. The public prefix is deliberate — a DSN is a write-only key that ships in the browser bundle by design, which is what makes the one variable enough for all three runtimes.

`src/lib/log.ts` writes one JSON line per event, and every place that catches an error reports both there and to Sentry: `ingest.*` in `POST /api/ingest`, plus `submission.failed`, `sign_in.failed`, `offer_edit.failed`, `offer_read.failed`, `admin_session_check.failed` and `detail_existence_check.failed`. Each carries the status or id that makes it findable, and the error goes through `errorFields`, which keeps the name, the code and the message.

That helper exists because of how errors serialize: `message` and `stack` are not enumerable, so `JSON.stringify(new Error("x"))` is `{}`, and passing the whole object logs nothing useful. Picking the three fields by hand keeps `P1001` and friends, which is what makes a Prisma failure findable.

A Prisma message is sanitized before it is logged. Prisma prefixes the cause with a quote of the source file it failed in, and those quoted lines carry whatever the call site held — an email, a submitted offer. Only the last line survives, so a duplicate key logs `Unique constraint failed on the constraint: user_email_key` and never the value that caused it. The rest stays in Sentry's stack trace, where it can be read but not scraped out of a log line. Neither the ingest token nor the bearer header is ever logged.

## Attribution

Every offer belongs to the restaurant that published it. The directory does not rewrite captions into new promotions and does not claim authorship of the content; it indexes, orders and links back to the original post. A restaurant that wants its offers removed from the directory can ask and they will be taken down.
