# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Entries are grouped from the commit history by Conventional Commit type, one section per release tag.

## [Unreleased]

Nothing pending.

## [1.1.1] — 2026-12-31

A patch release that fixes the exported account list for the scraper: the "Descargar cuentas" download and `npm run accounts:export` now group handles by city, so Bogotá and Medellín accounts are no longer captured as Tunja.

### Fixed

- **City-grouped accounts export (#127).** Both exporters emit `[city]` sections using the scraper's account-list format, with the shared grouping in `src/lib/restaurants/accounts.ts`; `getScraperAccounts` returns groups and the CLI export reuses the same helper.

### Note

- No Prisma schema or migration changes are included. Release CI runs the full matrix: build and drift, Postgres database suite, Playwright e2e and Lighthouse.

## [1.1.0] — 2026-12-30

The first follow-up release after 1.0.0: Prisma Migrate prefers Neon's direct connection, public city links and the header city switcher show an accessible pending indicator, the offer detail back link gains the same chevron as restaurants, and the README is refreshed with current facts and screenshots.

### Added

- **City loading feedback (#123).** Selecting a city on the landing page or in the header city switcher shows the existing accessible spinner (`LinkPending` / `useLinkStatus`, announced as `Cargando ofertas de <ciudad>`) while navigation is pending, with an e2e test that delays `/tunja`.

### Changed

- **Direct Prisma Migrate URL (#121).** `prisma.config.ts` reads `DIRECT_URL` first for Prisma CLI/Migrate and falls back to `DATABASE_URL` when unset, so Vercel can point migrations at Neon's direct endpoint while the app keeps the pooled connection; `.env.example` and README document the optional variable.
- **README refresh (#122).** README wording, quick start, configuration, stack and data-flow sections plus screenshots now match the multi-city MordisCO product and current commands.

### Fixed

- **Offer detail back affordance (#124).** The “Volver a las ofertas de hoy” link now shows the same left chevron as the restaurant detail back link.

### Note

- No Prisma schema or migration changes are included. Release CI runs the full matrix: build and drift, Postgres database suite, Playwright e2e and Lighthouse.

## [1.0.0] — 2026-12-30

The first stable release: the single-city Tunja catalogue becomes the MordisCO multi-city platform, with a curated city/zone/neighbourhood catalogue, city-scoped routing and metadata, accessible admin feedback, pagination that lands on its list heading, and full-width mobile controls throughout the panel.

### Added

- **Multi-city platform under MordisCO.** Public routes move to `/tunja`, `/bogota` and `/medellin`; `/` becomes the city selector; legacy flat URLs redirect with `301` to `/tunja/...`. `OfferReader` now requires a city scope, and city/zone/neighbourhood labels drive cards, filters, JSON-LD and OpenGraph metadata.
- **Curated location catalogue and admin CRUD.** New `City`, `Zone` and `Neighbourhood` tables are seeded by migration with Tunja (5 zones, 145 neighbourhoods), Bogotá and Medellín starter catalogues. `/admin/ubicaciones` creates, edits, archives and unarchives locations with typed validation, in-use guards, audit entries and no hard deletes.
- **City-aware audit history.** `AuditLog.cityId` is persisted on every new audit row and backfilled for existing rows; `/admin/historial` filters by city and displays location changes.
- **Admin toast notifications.** A shared `ToastProvider` renders an accessible top-layer popover with `aria-live` announcements, explicit close button, focus-aware auto-dismiss and reduced-motion support. Confirms restaurant creation/edit/approval, offer edit/withdraw/restore/approve/reject, restaurant archive/unarchive/reject/restore and location create/edit/archive/unarchive; editing a restaurant also refreshes the RSC row and remounts its fields.
- **Pagination links land on their list heading.** `Pagination` now appends each list's `scrollTargetId` anchor to page links across the public offers, upcoming offers and restaurant pages, and every admin list; section headings use `scroll-mt-4`.
- **Public site link in the admin header.** `Ver ofertas` sits beside `Salir`, grouped for narrow widths, and opens the public city selector at `/`.

### Changed

- **Brand and metadata.** Global metadata, legal pages, OpenGraph cards and `WebSite` JSON-LD use MordisCO; city pages emit city-scoped canonicals, URLs and `addressLocality`/`addressRegion`.
- **Forms and admin.** Public submissions and the admin restaurant forms are city-scoped with an optional neighbourhood and explicit zone; admin queue, published offers and directory lists display/filter by city.
- **Full-width mobile controls in the panel.** Filter fields in the moderation queue, published offers, audit history, locations and restaurants stretch to the form width on mobile; the location city selector, shared location selects, create-restaurant fields and login inputs do the same. Desktop widths remain via `sm:w-auto` and explicit `sm:w-*` variants.
- **Dependency refresh.** `better-auth` and `@better-auth/prisma-adapter` 1.7.31 → 1.7.32, and `@sentry/nextjs` 11.28.0 → 11.29.0 (Dependabot #112); `next` stays on 16.5.3 and the `effect`/`mysql2` overrides remain.

### Fixed

- **Duplicate rule under the Ubicaciones tabs.** The tab bar's bottom border is now the only rule; Ciudades and the Zonas/Barrios view drop their extra top border and start `24px` below the tabs.

### Note

- The multi-city migration adds the location tables and city-scoped columns (`Restaurant.cityId`, `AuditLog.cityId`). `npm run build` applies it via `prisma migrate deploy`, so the build requires `DATABASE_URL`; keep migration rehearsal and `db:drift` in the release gate.
- Public URLs move under `/{city}` with `301` redirects preserving old links; external bookmarks and indexed legacy URLs should be checked after deploy.
- Release CI runs the full matrix: build and drift, Postgres suite, Playwright e2e and Lighthouse.

## [0.11.1] — 2026-12-23

Dependency-only patch release: refreshes the seven minor/patch dependency updates from Dependabot while preserving every application change from 0.11.0.

### Changed

- **Dependency refresh.** `better-auth` and `@better-auth/prisma-adapter` 1.7.30 → 1.7.31 (session/cookie handling fixes), `@sentry/nextjs` 11.27.0 → 11.28.0 (Next.js proxy tracing and runtime dependency security fixes), `next` and `eslint-config-next` 16.5.2 → 16.5.3 (backported bug fixes), `@lhci/cli` 0.17.0 → 0.18.0 (Lighthouse 13.9 and `ws` security fix), and `@playwright/test` 1.66.0 → 1.66.1 (browser rolls). The `effect@3.22.1` and `mysql2@3.27.0` overrides remain in place.

### Note

- No application code, Prisma schema, migration or environment changes. PR #108 passed the full CI matrix after rebasing onto 0.11.0, and the existing `/proximas-ofertas`, social previews, SEO crawl, e2e and Lighthouse checks remain green.

## [0.11.0] — 2026-12-23

The release that hardens the pre-launch security baseline and polishes the public catalogue for mobile and social sharing: ingest rate limiting, stricter public submissions, production HTTPS enforcement and admin password rotation; generated social preview cards, single-row filter scrollers, compact mobile headers, Bogotá local dates and the `/proximas-ofertas` route rename; plus an automated SEO crawl and a patched `mysql2` dependency.

### Added

- **Ingest rate limiting and stricter submissions.** `POST /api/ingest` allows 60 requests per hour per hashed token using the `rateLimit` table and prunes expired windows for that identity. Public offer submissions only accept approved, non-archived restaurants.
- **Production HTTPS guard and admin password rotation.** `NEXT_PUBLIC_SITE_URL` must use `https://` when `VERCEL_ENV=production`; `npm run db:admin:password` rotates the admin credential with `--update-password`, while normal seeding leaves an existing password untouched.
- **Generated social previews.** A shared `renderOgImage` helper produces 1200×630 Open Graph cards for the home page and every offer through root and per-offer `opengraph-image` routes; pages expose `summary_large_image` Twitter metadata and an e2e test fetches the real PNGs.
- **Upcoming offers route rename.** `/semana` moves to `/proximas-ofertas` with a `308` redirect that preserves query parameters; navigation, H1, metadata, canonical, sitemap, admin revalidation, Lighthouse URLs, JSON-LD tooling and tests are updated.
- **Single-row scrollable filters.** Categoría and Zona render as one row each with bold headings, edge-only fades driven by `IntersectionObserver`, fixed scroll-arrow slots, active-filter `scrollIntoView` and reduced-motion handling.
- **Bogotá business dates.** `dateKeyInBogota()` (`America/Bogota`) now drives offer status, days left, the upcoming window, submission validation and `publishedAt`; date-only storage stays pinned to UTC midnight.
- **SEO crawl and dependency audit.** `tests/e2e/seo-crawl.test.ts` audits every sitemap URL for HTTP 200, one H1, unique titles, descriptions, canonical, noindex, broken internal links and noindex 404s. CI runs `npm audit --audit-level=high` and overrides `effect` and `mysql2` to patched versions.

### Changed

- **Mobile header and page headers are compact.** The mobile site header uses two rows (brand + muted “Envía tu oferta”, then primary navigation); home, upcoming offers and restaurants use smaller mobile H1s, a single date/summary meta line, tightened padding and reduced filter/list gaps.
- **Restaurant signup entry point.** “Agrega tu restaurante” leaves the global header and footer and becomes a button on `/restaurantes` in both mobile and desktop views.
- **Footer and full-screen shells.** The public footer stays pinned to the viewport bottom on short pages, and full-screen shells use `svh` so mobile browser chrome does not shift layout.
- **Small labels and controls.** 9–10px labels are raised to 11px, card status rows to 12px, long button labels stay on one line, long strings wrap, and the desktop column divider uses an eased fade.
- **Dependencies and docs.** The Dependabot minor/patch group is refreshed, the stale `/scraper` Dependabot entry is removed, and `.env.example`/README document the production HTTPS requirement.

### Fixed

- **Mobile form fields no longer overflow.** `fieldset { min-width: 0 }` removes the `/enviar` overflow at 320px, and the reflow e2e test now waits for the hydrated form before measuring.
- **Restaurant back link affordance.** The “Volver a restaurantes” link gains a left chevron aligned to the text.
- **High-severity dependency advisories.** The `effect` and `mysql2` overrides keep `npm audit --audit-level=high` at 0 vulnerabilities without upgrading Prisma.

### Note

- No Prisma schema or migration changes are included. `mysql2@3.27.0` is a temporary override for Prisma 7.10.1 until Prisma ships a fixed dependency; the release CI covers build, database, Playwright e2e and Lighthouse.
- Status and upcoming windows now turn at Bogotá midnight instead of 7 p.m. local. Free SEO checks include the sitemap crawl, Lighthouse CI and schema.org validation; Search Console submission and keyword/backlink research remain manual.

## [0.10.0] — 2026-12-19

The release that makes the moderation panel table-like and the public catalogue easier for Google to read: search, filters, status pills and numbered pagination in the admin; readable Sentry stack traces with release tags; and clearer Tunja titles, WebSite structured data and Search Console verification support.

### Added

- **Search, filters and numbered pagination in the admin.** An accent-insensitive, multi-word search helper (`src/lib/search.ts`) powers the moderation queue, published offers and restaurant directory; restaurants add category and state filters, offers keep the restaurant selector, and every filter lives in the URL, survives reload and is preserved by pagination links. `Pagination` now shows numbered pages with an ellipsis window and `Mostrando X–Y de Z` when given a total and page size, while `Página X de Y`, `Anterior` and `Siguiente` stay intact.
- **Admin row and status primitives.** `AdminRow` renders borderless zebra rows; an open edit disclosure switches the row to `surface` and draws a 1px interior `outline-line` so it cannot merge with the next row. `StatusPill` pairs semantic tones with a dot and text label for pending, published, rejected, archived, withdrawn and audit actions.
- **Restaurant directory rows.** The bordered two-column card grid becomes zebra rows with initials avatars, status pills, right-aligned metrics and compact row actions; `Agregar restaurante` opens from a primary-action disclosure. Pending, directory, rejected and archived sections keep their separate page parameters.
- **Sentry source maps and release tags.** `withSentryConfig` uploads source maps after Turbopack production builds when `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` are set, and a failed upload warns instead of blocking the deployment. The release name resolves as `SENTRY_RELEASE` → `VERCEL_GIT_COMMIT_SHA` → `local` and is injected into client, server and edge `Sentry.init` calls.
- **Search-facing metadata and structured data.** Titles, descriptions and H1s name the service and city (`Ofertas de restaurantes en Tunja`, `Restaurantes en Tunja`, `Ofertas de la próxima semana en Tunja`); offer descriptions lead with restaurant and Tunja; restaurant detail titles say `ofertas vigentes`; the public layout emits a `WebSite` JSON-LD entity; the sitemap includes `/enviar` and `/agregar-restaurante`; `GOOGLE_SITE_VERIFICATION` adds the Search Console meta tag.
- **Tests and docs.** New unit tests cover normalized search, page-number windows, Sentry build settings and the `WebSite` JSON-LD; e2e covers admin search/filter, numbered pagination and the public `WebSite` block. `.env.example` and the README document Sentry build variables and Search Console / indexing guidance.

### Changed

- **Moderation queues and offer lists use zebra rows.** Queue, published, withdrawn and history views drop card borders in favour of `AdminRow`, status pills and compact header actions; search and filter controls sit above the lists. Archive and reject explanations moved from every row to the section description, and row actions (`Aprobar`/`Rechazar`, `Archivar`, `Retirar del catálogo`, `Rechazar` proposal) live in the header instead of stacking beneath an open form.
- **Inline edit forms use responsive grids.** Edit offer, edit restaurant and pending-restaurant approval forms use 2–3 column field grids on desktop and one column on mobile, with a compact left-aligned save button (`self-start`) and `w-full` controls.
- **Public descriptions include the city.** The root description reads `Ofertas y descuentos de restaurantes en Tunja, actualizadas desde Instagram.` and the default title starts with `Ofertas de restaurantes en Tunja hoy`.

### Fixed

- **CSP allows Sentry's US-region ingest host.** `connect-src` now permits `https://*.ingest.us.sentry.io` in addition to `https://*.ingest.sentry.io`; the regional DSN could not be reached before (verified in Chromium: HTTP 200 and zero console violations).
- **320px form controls no longer overflow.** Inputs and selects use `w-full`, removing the 23px intrinsic-width overflow inside inline edit forms.
- **The admin table formulas no longer look like cards.** Removing per-cell borders, adding zebra rows and moving actions to the header keep the panel readable at a glance.

### Note

- Google Search Console verification requires `GOOGLE_SITE_VERIFICATION` in Vercel and a redeploy; ranking positions and Google AI citations cannot be guaranteed by code. No Google Business Profile is created because the project is a web directory without a physical address.
- The production URL is currently `https://tunjadescuentos-pi.vercel.app/`; no custom domain is configured yet.

## [0.9.0] — 2026-12-17

The release that makes the catalogue readable a page at a time and gives every click an answer: public and panel lists paginate without losing filters, server actions report their progress, rejecting a pending offer asks first, and the development CSP finally allows React's debugging `eval()` without widening production.

### Added

- **Pagination on every public list and in the panel.** `/`, `/semana` and `/restaurantes/[slug]` show 12 offers per page; the moderation queue, published and withdrawn offers, each restaurant section and the audit history page too (10 rows per admin list, 50 history entries). Page links preserve the active filters and the other sections' page, omit the parameter on page 1, fall back to 1 for invalid values and clamp an out-of-range page to the last one. Filter changes drop the page parameter, so narrowing a list starts on page 1. The `ItemList` JSON-LD describes only the offers on the current page.
- **The audit history pages at the database.** `auditHistory(page, pageSize)` runs `count()` plus `skip`/`take` ordered by `createdAt desc, id desc`, so entries past the old 100-row cap are reachable and the summary reports the real total. The rest of the lists still load and slice in memory, matching the catalogue repository.
- **One shared pager** (`Anterior` / `Página X de Y` / `Siguiente`) with a Spanish `aria-label`, `aria-disabled` endpoints and one rule per list boundary; the pager sits under the last item's rule instead of drawing a second line.
- **Pending feedback on links and actions.** `PendingButton` disables a server-action button and swaps its label (`Aprobando…`, `Retirando…`, `Restaurando…`, `Archivando…`, `Desarchivando…`, `Devolviendo…`, `Saliendo…`) for Aprobar, Retirar, Restaurar, Rechazar proposals, Archivar, Desarchivar, Devolver a la cola and Salir. `LinkPending` adds a `<progress>` spinner inside pagination links, offer card titles and restaurant card titles while the next page loads; navigation and filter links keep their own.
- **A confirmation dialog before rejecting an offer.** `Rechazar` in the moderation queue now opens a native `<dialog>` with the offer title, a warning that it cannot be restored from the panel, and Cancelar / Rechazar oferta buttons. Cancel leaves the row untouched; confirm runs the existing `moderateOffer` action. The backdrop is warmed ink at 45%.

### Changed

- **Buttons answer a press.** Every `<button>` shrinks to `scale(0.95)` and receives a 16% ink inset fill on `:active`, transitioning with `--ease-out-strong` (`cubic-bezier(0.23, 1, 0.32, 1)`); the inset fill stays under `prefers-reduced-motion`, which drops the transform. Disclosure chevrons use the same ease-out, and `animate-pulse` skeletons stop under reduced motion. The loading spinner stays linear because a constant rotation should not ease.
- **Headings balance and figures line up.** `h1`, `h2` and `h3` use `text-wrap: balance` globally; `tabular-nums` reaches the pagination count, admin queue metadata, admin offer validity lines, admin counts and dates, history timestamps and RestaurantCard's active-offer count (the offer value already had it).
- **Offer card and restaurant card title links show their pending spinner** while the next page loads; the stretched offer link remains a single link so the whole card stays clickable.

### Fixed

- **The development console no longer reports `eval() is not supported`.** `contentSecurityPolicyFor(nodeEnv)` adds `'unsafe-eval'` to `script-src` only for development, following Next's CSP guidance for React's debugging stacks; production still serves `script-src 'self' 'unsafe-inline'`. `scripts/dev.mjs` pins `NODE_ENV=development` for the dev server so a shell exporting `production` cannot make `next dev` evaluate the config as production while serving React's development build.
- **Rejecting a pending offer asks first** because it has no restore view in the panel; the dialog replaces the one-click action instead of relying on hold-to-confirm, which is poor for keyboard and motor accessibility.

### Note

- No `loading.tsx` boundaries were added: the no-JavaScript test documents that a route loading boundary leaves public pages stuck on the skeleton without JS, so pending indicators cover navigation instead.
- All lists except the audit history still fetch the full result set and slice in memory; if the catalogue grows much larger, those reads are the next to move into SQL.
- Rejected pending offers have no restore section yet; the confirmation dialog is the guard until one exists.
- `'unsafe-eval'` is limited to development; the unit test guards the production policy against it.

## [0.8.0] — 2026-12-14

The release that closes the legal gap around the public forms and takes the scraper's account list out of the developer's machine: privacy and terms pages, recorded consent on every public submission, and an export you can trigger from the admin panel.

### Added

- **`/privacidad` and `/terminos`**, in Spanish and linked from the footer, plus a GitHub link for data-rights requests. There is no cookie policy on purpose: the only cookie is the strictly necessary admin session one.
- **A required consent checkbox on `/enviar` and `/agregar-restaurante`**, validated server-side with Zod and unchecked by default. A rejection keeps the typed values. A nullable `consentedAt` on `Offer` and `Restaurant` records when it was accepted; the migration is additive, so existing rows keep it null.
- **`npm run accounts:export`** writes `accounts.local.txt` from the approved, non-archived restaurants that have a handle, normalised, deduplicated and sorted. It refuses to overwrite the file when the query returns nothing.
- **A "Descargar cuentas" button on `/admin/restaurantes`** downloads the same file from `/admin/restaurantes/cuentas`, behind the admin session. Both paths share the formatter and the visibility rule.

### Fixed

- **The public header on mobile** wraps its five links into two balanced rows below 500 px instead of pushing the first ones past the left edge and clipping the last one; above 500 px it stays on one row. All links are reachable at 320 px, at the cost of 52 px of header height.
- **The header groups its links** with a decorative dot: the date views (`Hoy`, `Semana`) apart from the rest, and `Restaurantes` apart from the two submission actions. The dots are `aria-hidden`.
- **One rule under the filters.** The filter bar already drew a bottom border; the list no longer adds a top border and 32 px of margin, so the first card sits 32 px below a single rule.

### Changed

- **The privacy policy no longer promises a retention rule for the audit log.** The app still records who approved or rejected each offer; the policy only describes the submission contact and the rate-limit IP as retained.

### Note

- The legal text is an engineering draft and should be reviewed by someone with legal training, especially the Ley 1581 and Ley 1480 sections.
- The exported account list is read-only and excludes pending or archived restaurants, so a proposal or an archived row never sends the scraper to content the public catalogue does not show.

## [0.7.0] — 2026-12-13

The release that lets visitors help fill the directory: a missing restaurant can be proposed from a public form, and every proposal waits for a moderator before it exists on the site.

### Added

- **A public form at `/agregar-restaurante`**, linked from the main menu and from the restaurant picker on `/enviar`, that asks for the same fields the admin form does — name, category, barrio and Instagram account — minus the identifier. It is a static page, ships a skeleton until hydration and keeps everything typed when a submission comes back with an error.
- **`Restaurant.moderation` (`pending`, `approved`, `rejected`) and `Restaurant.createdAt`.** The migration is additive and defaults `moderation` to `approved`, so every existing row and every admin-created restaurant stays live; only a visitor's proposal starts `pending`. The queue orders by `createdAt`, oldest first.
- **A "Propuestos por visitantes" queue in `/admin/restaurantes`.** A moderator opens the proposal, corrects any field (including the identifier), approves it, or rejects it. Rejected rows stay hidden and can be returned to the queue from a "Rechazados" section. Approve, reject and restore share the offer moderation's transaction-with-audit-row pattern (`entity: restaurant`).
- **The identifier is derived from the name** (`Café Ñandú & Bar` → `cafe-nandu-bar`), gets a `-2` suffix on collision, and stays editable until approval, because the visitor never picks a public URL and the primary key cannot guess it.

### Changed

- **Every public read now requires `moderation = 'approved'`.** Home, week, directory, offer and restaurant pages, the sitemap and the scraper's account lookup all pass through the catalogue load (or its two direct siblings), so a pending or rejected restaurant is absent from all of them and its detail URL answers 404.
- **Both proposal forms echo what was typed when the action is rejected**, so a validation error does not cost the visitor the form nor the moderator the correction.
- **Dependencies (Dependabot, #82):** `better-auth` and `@better-auth/prisma-adapter` 1.7.30, `@sentry/nextjs` 11.25.0, `next` and `eslint-config-next` 16.5.1, `@lhci/cli` 0.17.0. Minor and patch only; CI re-ran on the updated branch before merging.

### Note

- The public form has no contact field, as requested: a moderator can approve or reject a proposal but has no way to reply to the submitter.
- `reviewedBy`/`reviewedAt` were left off `Restaurant` on purpose: the audit log already records who decided and when, and no screen reads those columns for restaurants.
- A proposal is gated by Zod, the closed category and barrio lists, the unique handle check and its own per-IP rate-limit bucket, but there is no captcha or email verification. The moderation queue is the control, and an unreviewed proposal holds its slug and handle until someone decides.

## [0.6.1] — 2026-12-08

Maintenance release: the admin directory stops wasting the width it was given, so 30 restaurants read as a grid of entries instead of a long half-empty column.

### Changed

- **`/admin/restaurantes` lays the catalogue out as a two-column card grid.** Every other panel view (queue, published offers, history) already ran at `max-w-6xl`; this one was pinned to `max-w-3xl`, which with 30 restaurants meant 30 rows using barely half the viewport. Each entry is now an `<article>` inside its `<li>`, so the list keeps its semantics while each record reads as a closed block. Two columns from `md` up, one below, verified at 1440, 1024, 768 and 375 px with no horizontal overflow at any width.
- **The create form stays at `max-w-2xl`.** The page is wide for the grid, not for inputs: a form at 72rem is hard to read line by line.
- **The archived section uses the same card treatment**, so the page does not speak two visual languages at once.

### Fixed

- **Opening an edit disclosure no longer stretches its neighbour card.** The grid's default stretch dragged the card beside an open form to the same height, leaving an almost empty box; `items-start` gives each card its natural height. Verified at 882 px against 268 px.

### Note

Card heights within a row are intentionally unequal when a form is open. Sharing heights (`subgrid`) was the alternative, and it buys alignment at the price of a large empty gap beside every open form.

## [0.6.0] — 2026-12-08

The release that makes a restaurant's location something a person recognises: the panel now asks for the barrio from the city's own list, and the filter keeps working because the zone is derived instead of typed.

### Added

- **A `Barrio` picker with the 145 urban neighbourhoods of Tunja**, taken from the Alcaldía's open dataset (`datos.gov.co`, `4ryc-k7fx`, 2022 division). The dropdown groups them by zone, so it reads as a map instead of an alphabetical wall of names. `Restaurant.neighbourhood` is a nullable column and its migration is additive, so existing rows keep working.
- **The neighbourhood shows on every surface a visitor reads**: the offer card, the restaurant card, the offer detail page, the restaurant page, the `/enviar` restaurant picker, the admin directory, and the JSON-LD `areaServed` that a search engine uses for local results. Rows saved before this release fall back to their zone, so no card loses its place line.

### Changed

- **`zone` is no longer a form field; it is derived from the barrio.** Free text had produced "Centro", "centro" and "UPTC" as three different filter options for the same place. Picking "Maldonado" now stores `centro`, so the two can never disagree and the public filter stays at five buckets (centro, norte, oriente, occidente, sur) instead of growing to one link per neighbourhood.
- **Category is a closed list of 13 values** for the same reason, replacing free text.
- **The edit form keeps an unknown value as an "(anterior)" option.** A restaurant saved before the lists existed could hold something like "UPTC"; without this, opening the form and saving any other field would have silently rewritten it.

### Fixed

- **The fixture catalogue stored barrios in the `zone` column.** `"zone": "UPTC"` and `"zone": "Las Quintas"` would have shown up in the public filter beside the real zones; they are now `neighbourhood` plus the derived zone.

### Note

The sector-to-zone mapping is the one judgement in `src/lib/restaurants/options.ts`: the dataset numbers its ten sectors without naming them, so each zone was read off the centroid of its sector's coordinates. If the city renames a sector, that mapping is the line to revisit.

## [0.5.1] — 2026-12-07

Maintenance release: the scraper leaves this repository for its own, so it can be kept current instead of quietly rotting behind a gitignore.

### Changed

- **The scraper lives in its own repository.** It was ignored here (`scraper/*.py`), which meant its source never existed on disk — only the two tracked files did — and it went stale with nobody noticing. It is now private, at [`InstagramScraper`](https://github.com/fabiancorrea27/InstagramScraper), and was recovered from this repository's history at `71ed3de~1` with its whole suite: **82 tests passing** there.
- **`ingest-contract.json` moves to `src/lib/offers/`.** The app imports it on every build, so deleting `scraper/` without moving it would have broken the build. It now sits next to `ingest-payload.ts`, the code that validates against it.

### Note

Splitting the two sides has a cost that no test here can pay: until now both read the *same* contract file, so drift was impossible. Now there are two copies, one per repository, and the unit test pins all five limits because that assertion is the only thing that can notice a limit changed on one side.

## [0.5.0] — 2026-12-07

The release that closes the catalogue's write loop: a restaurant can be corrected and taken out of the site from the panel, and archiving is the answer to deleting rather than the delete itself.

### Added

- **Edit and archive a restaurant from the panel** (`/admin/restaurantes`). Name, category, zone and Instagram account are editable; the identifier is not, because it is the primary key and the public URL. Each write and its audit row share one transaction, as the offer actions already did.
- **`AuditAction.archive` and `AuditAction.unarchive`**, so the history reports who took a restaurant out and who put it back.
- **An archived section in the directory**, with its own restore button, so pulling a restaurant from the site is a two-click operation rather than a manual `UPDATE`.

### Changed

- **Archiving replaces deleting, and it hides the offers too.** There was no delete at all: `Offer.restaurantId` is `RESTRICT`, so the database would have refused one for a restaurant that had offers. An archived row keeps its identity and is reversible, and since every public view loads the catalogue through one method, filtering there hides the restaurant *and* its offers from home, week, the directory, the offer and restaurant pages and the sitemap. Both URLs answer 404 immediately instead of rendering a page the catalogue no longer lists.
- **The ingest reports an archived account as unknown.** The alternative was writing offers into a restaurant nobody can read. It lands in `unknownAccounts` on each delivery, which is the operator's cue to unarchive it or stop tracking the account.

### Fixed

- **The create form could not be addressed by a label.** Once each directory row carried its own edit form, every field named "Nombre" matched all of them. The create form now has an accessible name, which fixed the spec and improved the screen.

### Note

The archive is admin-only in one respect: the moderation queue and `/admin/ofertas` do not filter by `archivedAt`, so a pending offer from an archived restaurant still appears there. Nothing about it reaches the public site, but archiving does not retire a decision someone was about to make.

## [0.4.0] — 2026-12-06

The release that closes the last gap in the catalogue: a restaurant can be added from the panel instead of from the database, and a delivery now reports what it did to each offer instead of a single counter.

### Added

- **Restaurant screen in the panel** (`/admin/restaurantes`): creates a restaurant with its name, category, zone, Instagram account and identifier, and lists the catalogue with each account and its approved offers. Until now an account had to exist before the ingest would accept its offers, and the only way to create one was a manual insert.
- **`AuditAction.create`** so the panel records who added a restaurant. The row and its audit entry share one transaction: if the log cannot be written, the creation rolls back.

### Changed

- **The ingest response separates four outcomes.** It answered `{ accepted, rejected }`, where `accepted` also counted refreshed rows and approved offers reopened by a text change, so a run that changed nothing and a run that quietly unpublished an offer looked identical. It now returns `accepted`, `updated`, `conflicts`, `rejected` and `unknownAccounts`, and the CLI prints the account names.
- **The scraper left version control.** `scraper/` and the seeded catalogue are gitignored and live on disk. The ingest contract they used to define now lives on the server side, where the endpoint enforces it.

### Fixed

- **`package-lock.json` reported the wrong version.** It stayed at `0.3.0` through the `0.3.1` release, so the lock disagreed with `package.json`. Both now read `0.4.0`.
- **The seed refused to write outside a known database** and the specs read real business rows. It now stops unless the target is a local database or the Neon preview branch, and the tests use an invented fixture catalogue.

## [0.3.1] — 2026-12-06

Maintenance release: dependency bumps and the CI gap that let a release tag go unverified.

### Changed

- **Dependency bumps** carried over from Dependabot: `next` and `eslint-config-next` 16.4.5 → 16.5.0, `react`/`react-dom` 19.3.0 → 19.3.1, `better-auth` and `@better-auth/prisma-adapter` 1.7.20 → 1.7.29, `vitest` 5.1.0 → 5.1.2, `@types/node` 24.19.2 → 24.19.4, `@types/react` 19.3.0 → 19.3.3, `instaloader` >=4.16 → >=4.16.1, `python-dotenv` >=1.0 → >=1.2.4.
- **Dependabot now targets `develop`.** It reads its configuration from the default branch, so this takes effect once it reaches `main`: until then a weekly run still opens against `main`, and every `@dependabot rebase` recreates the branch from that base and undoes a manual retarget.

### Fixed

- **A published tag ran no CI.** `ci.yml` triggered only on `push` and `pull_request` to `develop` and `main`, so `v0.3.0` — the one ref that ships — was the only one nothing verified. Tags matching `v*` now run the same gate.
- **Any branch could open a pull request to `main`.** The `guard-main` ruleset requires a PR and passing checks but cannot see the head branch, so a `feature/*` branch could merge straight to production. `all-green` now fails when a PR to `main` does not come from `release/*`. It lives inside the job the ruleset already requires, so no ruleset change was needed.

### Note

`better-auth` 1.7.29 marks an "Action required" change for plugins reading `updateVerificationByIdentifier` or `createVerificationValue`, which must now handle `null`. This project uses only `emailAndPassword` and never calls those, so the change does not apply.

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

[Unreleased]: https://github.com/fabiancorrea27/TunjaDescuentos/compare/v0.3.1...HEAD
[0.3.1]: https://github.com/fabiancorrea27/TunjaDescuentos/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/fabiancorrea27/TunjaDescuentos/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/fabiancorrea27/TunjaDescuentos/releases/tag/v0.2.0
