# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Entries are grouped from the commit history by Conventional Commit type, one section per release tag.

## [Unreleased]

Nothing pending.

## [0.3.0] — 2026-12-06

The release that turns a read-only catalogue into a product: offers arrive from the scraper and from restaurants, wait for moderation, and the deploy applies its own schema.

### Added

- **Authenticated ingest endpoint** (`POST /api/ingest`), the scraper's write path. Bearer token compared with `timingSafeEqual`, request body streamed and refused past 2 MB while still arriving, payload validated against `scraper/ingest-contract.json` so both sides cannot drift.
- **Single-administrator sign-in** with Better Auth and a server-side guard that keeps `/admin` private. Database-backed rate limit on sign-in attempts, because `auth.api.signInEmail` bypasses the router that holds Better Auth's own limiter.
- **Moderation queue** that approves or rejects pending offers, with an audit log recording who decided and when. Every write and its audit row share one transaction.
- **Offer editing and withdrawal** from the panel, plus restore for a withdrawn offer.
- **Public submission form** (`/enviar`) where a restaurant submits an offer that waits for moderation, with a confirmation page (`/enviar/gracias`).
- **Scraper pipeline** (`scraper/`): capture the latest posts of the listed accounts, turn a caption into an offer or send it to review, and deliver the run to the ingest endpoint.
- **Content Security Policy** and hardening headers, plus Sentry for production errors.
- **CI pipeline** with `checks`, `database` and `lighthouse` jobs and a required `all-green` gate; accessibility and performance regressions block the merge.
- **Test infrastructure**: Vitest unit suite, database suite against a real Postgres, Playwright e2e including a no-JavaScript pass, and Lighthouse CI thresholds.
- `npm run stack` for an idempotent local environment, and `npm run db:admin` to create the administrator.

### Changed

- **Public frontend redesign**: ruled entries instead of boxes, with the offer value in a fixed left column on the title's baseline in a two-column grid from `46rem`. New colour system, and the header no longer overflows at 320px.
- **Offer values normalised by type** (`offerHighlight`): a percentage leads a discount, a price or description leads a combo, and free text becomes a detail line only when it adds something the headline does not say.
- **Offer detail** opens with the normalised value at 48px, with a `loading.tsx` covering the first render.
- **Restaurant selection on `/enviar`** is a choice from the directory rather than free text, so an anonymous request cannot create rows or set the public filter values.
- **`npm run build`** is now `prisma migrate deploy && next build`, so the deploy applies the schema instead of assuming a current database.

### Fixed

- **The submitter's contact could be published.** It was appended to the published conditions, so approving a submission published a private phone or email. It has its own column, and the read path still strips the legacy suffix from rows written before the change.
- **Rate-limit pruning deleted other clients' counters.** The prune matched by prefix, and an IPv6 address contains `:`, so the prefix crossed into other keys and reset their quota. It now enumerates exact keys.
- **The forwarded client address became a rate-limit key unvalidated.** It is now parsed as an IP, with a source port stripped, so unparseable values collapse to one bucket instead of granting a fresh quota per request.
- **Approved offers could be overwritten without review.** Re-ingesting changed text on an approved offer now reopens the moderation decision instead of publishing it behind the earlier approval.
- **The sitemap could emit invalid XML.** Path segments are encoded before the serializer writes them into `<loc>`, which does no XML escaping.
- **The catalogue was unreachable without JavaScript.** A `loading.tsx` boundary shipped the skeleton as the initial HTML; the public routes render server-side again.
- **The submit form emptied itself on a rejected submission.** The action returns the raw values and the form remounts, so the sender no longer retypes the whole offer to fix one field.
- **The header overflowed at 320px** and drew 152px of chrome; it is now 108px and scrolls its own track.
- **Filter category labels were lowercase** while the zones beside them were capitalised. Only the label is capitalised — the value remains the URL key.
- **Filter links had no pending feedback**, and the active filter now carries `aria-current="page"`.
- **CI had no database for Playwright.** The `webServer` starts before `globalSetup`, so the database step moved into the workflow; the drift check now runs after the build, comparing a migrated database.
- **Admin edits shared field ids**, so every card in a list pointed its labels at the first one.
- **Reseeding reset moderation decisions.**
- **`generateMetadata` read an unstable date**, logging `unstable value` on every request.
- **The admin seed did not read `.env`**, so `tsx` never saw the credentials.

## [0.2.1] — 2026-11-10

### Fixed

- **Missing offers and restaurants returned a soft 404.** Navigation now returns a real 404 status.
- **The sitemap declared a `lastmod` it could not support**, teaching crawlers to distrust it. The field was removed.

### Changed

- Added the pull request template.

## [0.2.0] — 2026-11-10

The first public release: a catalogue of offers read from Postgres.

### Added

- **Public offer listing** with status derived from validity dates, a week view, and filtering by category and zone.
- **Offer detail page** and a restaurant directory with per-restaurant pages.
- **Metadata, sitemap, `robots.txt` and schema.org JSON-LD** for offers and restaurants.
- **Postgres as the source of truth**: Prisma schema, first migration, and a repository behind the `OfferReader` contract so the in-memory and Prisma implementations are interchangeable.
- **Environment validation** at startup, and `not-found` / `error` screens.

## [0.1.0] — 2026-11-10

Initial scaffold: the Next.js application, the offer status rule and the fixture catalogue the later releases replaced with Postgres.

[Unreleased]: https://github.com/fabiancorrea27/TunjaDescuentos/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/fabiancorrea27/TunjaDescuentos/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/fabiancorrea27/TunjaDescuentos/releases/tag/v0.2.0
