<h1 align="center">Tierlist Maker</h1>

<p align="center">
  Rank TV, anime, manga, and game characters, or rank anime titles themselves. No account needed.
</p>

<p align="center">
  <strong><a href="https://tierlist-fawn.vercel.app/">Make a tier list</a></strong>
  &nbsp; · &nbsp;
  <a href="images/README/stranger-things.png">See the finished PNG</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/README/board-dark.png">
  <img src="images/README/board-light.png" alt="A Stranger Things ranking in progress. Steve, Dustin, Eleven, and Joyce are in S tier, with nine characters left to rank." width="100%">
</picture>

## Features

- **Rank characters:** Search for a TV show, anime, manga, or game to load its cast and portraits.
- **Rank gacha rosters:** Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Fate/Grand Order, Arknights, Blue Archive, and Nikke. Sort and filter each one by what its players care about, such as elements, roles, Noble Phantasms, or operator branches.
- **Game themes:** Work the switch on a gacha board to turn it into a menu screen from its game, with its own backdrop, cards, and transitions. Downloads match.
- **Rank anime titles:** Start from the highest rated, most popular, or a specific season.
- **Customize tiers:** Add, rename, recolour, reorder, or delete them.
- **Save:** Keep rankings in your browser, then preview, resume, or delete them from **Saved lists**.
- **Share a link:** Friends see your ranking and can make their own from the same cast. No account or server storage, because the link holds the ranking.
- **Download:** Get an image in light or dark mode, or pick the file type, quality and size ([*Game of Thrones* example](images/README/GameOfThronesTierlistExample.png)).

### Anime by season

Switch to **Anime titles** → **By season**, then pick any year back to 1917. Rank the top 25, 50, 100, or every title, with or without shows continuing from earlier seasons. Click the small fanned covers to preview a season's lineup, including scores and genres.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/README/seasons-dark.png">
  <img src="images/README/seasons-light.png" alt="The season picker for 2026, showing covers and title counts for winter, spring, summer, and fall. Fall is selected." width="100%">
</picture>

### Quick Assign

Dragging a long cast gets tedious. Click or tap a portrait and pick a tier instead. It works by keyboard too: focus a portrait → **Enter** → **↑** / **↓** → **Enter**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/README/quick-assign-dark.png">
  <img src="images/README/quick-assign-light.png" alt="Karen Wheeler’s Quick Assign menu with S highlighted and Unranked checked." width="300">
</picture>

### On your phone

The unranked tray sits above your tiers. Tap a portrait for Quick Assign, or hold briefly and drag. **Show all** expands the tray for big casts, and downloads include every tier at full width.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/README/mobile-board-dark.png">
  <img src="images/README/mobile-board-light.png" alt="The Stranger Things board on a phone, with the unranked tray above the tiers." width="260">
</picture>
&nbsp;
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/README/mobile-quick-assign-dark.png">
  <img src="images/README/mobile-quick-assign-light.png" alt="The Quick Assign menu for Karen Wheeler open on a phone." width="260">
</picture>

## Built with

- React, TypeScript, Vite, and [Material UI](https://mui.com/), hosted on Vercel
- TV data from [TVMaze](https://www.tvmaze.com/api), anime and manga from [Tenrai](https://api.tenrai.org/documentation), games from [IGDB](https://www.igdb.com/)
- Gacha rosters from the community databases listed in [`scripts/rosterSources.ts`](scripts/rosterSources.ts)
- UI designed using Impeccable

## History

The app started in 2020 and has been rebuilt since. [The history page](docs/history/) follows it through screenshots of every era, and explains how to add the next milestone.

## Run it locally

Needs Node 26 and pnpm 12.30.1.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm start
```

Game search also needs `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` in `.env.local`. Everything else works without keys.

### Analytics

[PostHog](https://posthog.com/) counts page visits and the events listed in [`src/analytics/analytics.ts`](src/analytics/analytics.ts), and collects errors and page speed, without cookies or recordings. Nothing is sent unless the build has a key:

1. In a PostHog project on the US cloud, turn on **Settings** → **Project** → **Web analytics** → **Enable cookieless tracking**. PostHog discards every event without it.
2. In Vercel, set `VITE_POSTHOG_KEY` to the project's public key (it starts with `phc_`) for Production only, then redeploy.

For a project on the EU cloud, change `us` to `eu` in the `/relay` rewrite in `vercel.json` and in `src/analytics/posthog.ts`.

### Gacha rosters

```sh
pnpm rosters          # refresh every game
pnpm rosters nikke    # or only some, by their file names in src/rosters
```

A [daily workflow](.github/workflows/rosters.yml) does this too and opens a pull request when something changed. A list that lost characters is rejected, because saves and shared links depend on their IDs. Pass `--allow-removals` if that was intended.

### Checks

```sh
pnpm check    # lint, formatting and types
pnpm format   # fix formatting
```

### Browser tests

```sh
pnpm exec playwright install --only-shell chromium   # once; add --with-deps on fresh Linux
pnpm test                                            # everything
pnpm test -g "touch controls"                        # a subset
```

<details>
<summary>What the tests cover</summary>

- Playwright runs the production build in Chromium to check dragging, touch, keyboard focus, saves, and image downloads.
- They also cover search errors, anime collections, custom lists, shared links, export options, and every save version. The [IGDB](server/igdb.ts) and [item list](server/items.ts) handlers are tested in Node.
- [Fixtures](tests/fixtures.ts) mock the providers, so live APIs aren't tested.
- Tests are grouped by feature in [`tests/`](tests). CI runs them on pushes and pull requests.
- The storage keys and saved format in [the save tests](tests/saves.spec.ts) must keep matching what people already have in their browsers. The same goes for the links in [the share tests](tests/share.spec.ts).
- Failed runs keep traces in `test-results/`, or in the `playwright-failures` CI artifact for seven days. Open one with `pnpm exec playwright show-trace path/to/trace.zip`.

</details>

<details>
<summary>Screenshot comparisons</summary>

On pull requests, CI builds the base commit and the pull request, then compares the home page, board and download options between them in light, dark and phone layouts. An intended design change fails this check too. Look at the images in the `visual-differences` artifact to decide.

No reference images are committed, because each operating system draws text differently. To compare locally, take them before you start changing the UI, then compare as you go:

```sh
pnpm test:visual --update-snapshots   # save how the app looks now
pnpm test:visual                      # compare after your changes
```

</details>

<details>
<summary>Roadmap and ideas</summary>

### Stuff to fix

- Migrate from MUI to a more modern approach?
  - Use Tailwind CSS?
  - Shadcn?
- Show more/pagination for searches?

### Future features/changes

- Character pool sorting/filtering?
  - Alphabetical, favorites, default, etc.
  - **main/supporting toggle**
- Add search box to the expanded unranked tray on mobile so I can filter characters by name without scrolling through the whole cast?
- Rank anything
  - use icons or emojis like Infinite Craft does in combination with a simple small LLM (local or something really cheap like Genma 4?)
- Clear tier and clear all characters actions
- Dynamic recommendations based on recent shows/anime?
- Custom image generation with GenAI?
  - Separate versions for API fetched and GenAI versions?
  - Hard-coded client-side, pre-generated examples
  - Custom, on-demand generation of items based on GenAI?
  - Generated images are more costly in terms of time and money...
  - Infinite-craft style emojis?
- Custom images upload
- Use a state management library like Redux/MobX/Zustand (if needed)
  - Jotai?
- Progressive Web App?

</details>
