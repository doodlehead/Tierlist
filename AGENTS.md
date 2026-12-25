# Tierlist

This React and TypeScript app uses Vite and Material UI to rank characters
from TV shows, anime, manga, games, and gacha games, or a list for any
category.

## Getting started

Use Node 26 (`nvm use` reads `.nvmrc`) and pnpm 12.30.1 to match CI. Run
commands from the repository root.

- Install dependencies with `pnpm install --frozen-lockfile --ignore-scripts`.
- Start the development server with `pnpm start`.
- Install Chromium once with `pnpm exec playwright install --only-shell chromium`.

## Working in the codebase

- Start in `src/pages/ListMaker.tsx` for search and cast selection.
- Board components live in `src/components/Tierlist/`. `Tierlist.tsx` connects
  the UI to `boardReducer.ts`. PNG export lives in `export.ts`, and
  `drawBoard.ts` draws long lists in parts so the page never freezes.
- Anime title rankings live in `src/components/AnimeCollections/`, and the saved
  lists panel lives in `src/components/SavedLists/`.
- Lists for any category start in `src/components/CustomLists/`.
  `src/utils/customLists.ts` holds their data, and `src/utils/wikipedia.ts` finds
  their pictures.
- Local saves live in `src/saves/`. `storage.ts` reads and writes them, and
  `migrations.ts` upgrades older formats. Keep older saves readable.
- Keep provider-specific API calls in `src/utils/tvMaze.ts`,
  `src/utils/tenrai.ts`, and `src/utils/igdb.ts`. Normalize titles and casts in
  `src/utils/media.ts`, and anime collections in `src/utils/animeTitles.ts`.
- Saves use media IDs as storage keys. `src/utils/mediaIds.ts` and
  `src/utils/animeBoards.ts` build and parse them. Keep the formats stable.
- Shared links hold a whole ranking. `src/share/shareLink.ts` writes and reads
  them, and `src/utils/paths.ts` holds the title addresses, which `vercel.json`
  repeats. Keep both formats stable and every old link readable.
- Link previews on social networks come from `server/preview/`. `vercel.json`
  sends crawlers there for title, collection, list and shared addresses, by the
  names in their user agents, and people always get the app. `handler.ts` writes
  the tags and `cards.tsx` draws the picture. `pnpm build` bundles both into
  `dist-server/`, which `api/preview.js` loads. The first screen's tags are in
  `index.html`, and `pnpm preview:image` redraws its picture. See any page's
  picture at `/api/preview?image=1&path=/tv/82` in development.
- Gacha games have no provider. `src/utils/gacha.ts` lists the games, and
  `src/rosters/` holds their characters. `pnpm rosters` refreshes them from the
  sources in `scripts/rosterSources.ts`, and a daily workflow opens a pull request
  with any changes. Never change or reuse a game or character ID, since saves and
  shared links hold them.
- Each roster also holds traits, such as an element or a class.
  `src/utils/gachaFilters.ts` says how each game sorts and filters by them, in
  that game's own words and order, and `src/utils/rosterFilters.ts` applies it.
  Traits stay out of saves, so the tray reads them from the roster.
- Game themes give each gacha board its game's look. `src/gameStyles/gameStyle.ts`
  lists the looks, and each folder beside it holds one, loaded only when used.
  Their CSS applies while `<html>` has `data-game`, and finds the board's parts by
  their `data-ui` attributes. `base.css` passes each look's colors on to the rest of
  the app. Draw all ornament from scratch, never from game artwork.
  `themeSwitch/` holds the switch, which is a different object for each game.
- Game requests go through `/api/igdb`. `server/igdb.ts` holds the handler,
  used by `api/igdb.ts` on Vercel and by `vite.config.ts` in development. It
  needs `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET`, for example in `.env.local`.
- Custom lists come from `/api/items`. `server/items.ts` holds the handler, used
  like the one for games. It sends each name as the model writes it, the kinds
  that help find pictures, then the finished list. `src/utils/itemStream.ts`
  reads them. It needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AUTH_TOKEN`, with
  `AI_GATEWAY_API_KEY` as the backup. Its free limits are small, so mock it in
  tests and repeated checks.
- Analytics live in `src/analytics/`. `analytics.ts` lists every event, and
  `posthog.ts` sends them through the `/relay` rewrite in `vercel.json`, along with
  page speed and errors. Uncaught errors and `ErrorBoundary` report themselves. Use
  `trackError` for a caught one that broke a feature. Never send anything that
  someone typed, which `redact.ts` removes from errors and addresses, and keep the
  privacy note in `Header.tsx` true.
  Nothing is sent without `VITE_POSTHOG_KEY`, which only production has.
- The project history page lives in `docs/history/`. Its README explains how to
  add a milestone.
- Read `PRODUCT.md` and `DESIGN.md` before changing the UI.
- Follow nearby component and styling patterns. Reuse Material UI components
  and the shared colors and tile sizes in `src/App.css`.
- Add conise comments to the code when making changes that are particularly complex or that are not self-explanatory

## Verification

- Write regression tests only when the user explicitly requests them.
- Run `pnpm check` before finishing any code change. It covers lint, formatting
  and types, including the tests. Fix formatting with `pnpm format`.
- Run `pnpm build` for a production build.
- Run `pnpm test` for browser checks. It builds the app and starts its own
  preview server. Use `pnpm test -g "touch controls"` for a focused run.
- Run `pnpm test:visual` to compare screenshots after UI changes. Save
  references first with `pnpm test:visual --update-snapshots`.
- For board interactions, check mouse, touch, and keyboard behavior. Browser
  tests live in `tests/`, one file per feature, and use mock API responses from
  `tests/fixtures.ts`.
