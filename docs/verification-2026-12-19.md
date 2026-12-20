# Production audit & UX/tracking verification — 2026-12-19

## Scope & SEO stability

- Target domain: `https://krillion-unlimited.app`
- Preserved all existing SEO signals without modifying homepage `<title>`, `<meta name="description">`, `<h1>`, canonical URLs, 65-URL `sitemap.xml`, 69 `noindex, follow` non-sitemap prompt pages, or 49 `noindex, follow` dated answer archives.

## Changes deployed

- Added shared `public/analytics.mjs` and injected `runtime-config` + `/analytics.mjs` consistently across dynamic Worker pages and exported Next.js static pages (honoring `GA4_ID`, `CLARITY_ID`, and `SITE.analytics.plausible`; disabled on localhost and WebDriver runs; raw typed answers are never attached to event payloads).
- Instrumented six game/CTA funnel events: `play_started`, `round_answered`, `dive_completed` (deduplicated per run), `review_opened`, `result_copied`, and `cta_clicked`.
- Added `∞ UNLIMITED` / `◷ DAILY DIVE` mode selection on `#game-cover`, reduced `#play-now` launch to a single `POST /api/start` roundtrip, corrected homepage brand link to `/`, and enabled mobile (`<=650px`) auto-scroll to `.game-hud` when entering active play.
- Added above-the-fold Play CTAs on `/krillion-endless/`, `/krillion-game/`, `/how-to-play/`, `/prompts/`, `/categories/*/`, and prompt detail pages; removed stray Play CTA from `/terms/`, `/contact/`, `/disclaimer/`, and `/privacy/`.
- Moved AdSense script injection out of Next.js `RootLayout` to build/Worker injection for eligible non-`skipAds`, non-`noindex` pages only, preventing client hydration from re-injecting `adsbygoogle.js` on legal/contact pages.

## Verification completed

- `npm test`: 39/39 passed.
- `npm run build`: 136 static pages + 65 indexable canonical pages built cleanly.
- `npm run check`: passed (`publicConfigSanitized: true`).
- Local browser acceptance (`scripts/browser-audit.mjs`, `scripts/seo-release-audit.mjs`, plus targeted desktop/mobile Playwright checks): all 11 core flows, 65 sitemap pages, all 5 game funnel events, mobile auto-scroll, top inner-page CTAs, and post-hydration legal AdSense isolation passed with 0 page errors.
- Live production verification (`https://krillion-unlimited.app`):
  - `/api/health` returned `ok: true`, `database: true`, `storage: true`.
  - `node scripts/seo-release-audit.mjs https://krillion-unlimited.app`: 65/65 passed (HEAD 200, slashless 301, canonical match, single H1, valid lastmod, breadcrumbs, FAQ schema parity, no-JS readable).
  - Desktop `1440×844` & mobile `390×844` Chrome acceptance: 0 errors, 0 horizontal overflow; mobile answering input lifted from `692–744px` to `462–514px`; desktop launch reduced from 2 requests (`4,453ms`) to 1 request (`3,923ms`); `/krillion-endless/` CTA moved from `4,801px` to `409px`, `/categories/sports/` from `8,977px` to `409px`, baseball prompt from `3,421px` to `344px`; all 4 legal/contact pages confirmed `0` AdSense after hydration and `0` stray Play CTAs.
  - `npm run indexnow`: HTTP 200, 65 URLs submitted.

## Open boundaries & operator actions

- Production Worker currently has `ADMIN_TOKEN` only; `GA4_ID` and `CLARITY_ID` secrets are not yet bound (`runtime-config` reports `hasGa4: false, hasClarity: false`). Binding secrets via `wrangler secret put` enables live third-party collection without redeploying code.
- Cloudflare Workers Free 5-cron account limit (`code: 10072`) prevented updating scheduled triggers during deploy; Worker script, static assets, and custom domains deployed normally and on-demand archiving via `/` / `/answers/*` / `/sitemap.xml` continues to function.
- Production verification intentionally stopped before completing round 7 to avoid polluting public leaderboards and 30-day observed rarity aggregates.
- Real-device iOS/Android soft-keyboard/audio behavior, GSC/Bing console metrics, and AdSense EEA/UK CMP flows remain outside automated checks and require operator confirmation.
