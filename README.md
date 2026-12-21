<h1 align="center">Tierlist Maker</h1>

<p align="center">
  Rank your favourite TV, anime, manga, and game characters. No account needed.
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

## Make your list

1. **Pick a title.** Search or choose a cover to load the cast and portraits.
2. **Rank the cast.** Drag portraits into tiers. Click a tier label to rename it, drag to reorder, or use the gear to change its colour.
3. **Save or share.** Resume a saved list in the same browser or download a PNG in light or dark mode.

### Quick Assign

Quickly assign characters into tiers by clicking or tapping a portrait, then picking a tier.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/README/quick-assign-dark.png">
  <img src="images/README/quick-assign-light.png" alt="Steve Harrington’s Quick Assign menu with S highlighted and Unranked checked." width="340">
</picture>

**Keyboard:** Focus a portrait → **Enter** → **↑** / **↓** → **Enter**.

[View the *Game of Thrones* example (seasons 1–7)](images/README/GameOfThronesTierlistExample.png)

## Implementation details

- Built using Typescript and React + Vite
- Deployed using Vercel
- Component library: [material-ui](https://material-ui.com/)
- TV show data fetched from [TVMaze's API](https://www.tvmaze.com/api)
- Anime and manga data fetched from [Tenrai's API](https://api.tenrai.org/documentation)
- Game data and images from [IGDB](https://www.igdb.com/)
- UI designed using Impeccable

## Browser tests

Use Node 26 and pnpm 12.30.1 to match CI. From the project root, run

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install --only-shell chromium
pnpm test
```

On a fresh Linux machine, add `--with-deps` to the browser install command.
The test command checks the test types, builds the app, starts Vite preview on
`127.0.0.1:4193`, and shuts it down when the run finishes. To run a subset,
use a title filter such as `pnpm test -g "touch controls"`.

### Why Playwright

Character dragging and tier reordering depend on browser layout and pointer
events. Playwright runs the production app in Chromium so we can check where
a card lands, whether a touch gesture commits a move, and whether keyboard
focus follows the moved row. The same runner exercises browser storage across
reloads and checks the downloaded PNG's name, signature and dimensions.
Chromium keeps the initial CI setup small. The touch test uses Chromium's
DevTools protocol, so it would need adapting for other browsers.

Each test gets fresh browser storage. [The fixtures](tests/fixtures.ts) supply
fixed TVMaze and Tenrai responses and inline images so changes in casts, API
rate limits and network outages don't affect results. The real search clients
and response mapping still run. This suite doesn't verify live providers or
pixel-level image appearance.

Add regression cases to [the board tests](tests/board.spec.ts) using visible
controls and assertions on the resulting board. GitHub Actions runs the suite
on pushes and pull requests. Failed runs retain screenshots and traces in
`test-results/` locally or the `playwright-failures` artifact in CI for seven
days. Open a downloaded or local trace with
`pnpm exec playwright show-trace path/to/trace.zip`.

## Stuff to fix

- Migrate from MUI to a more modern approach?
  - Use Tailwind CSS?
  - Shadcn?
- Show more/pagination for searches?

## Future features/changes

- Character pool sorting/filtering?
  - Alphabetical, favorites, default, etc.
  - **main/supporting toggle**
- Better image export
  - Quick export will pick default settings like now
  - Add "customize export" option that will allow more options:
    - show unsorted section
    - resolution, compression, format?
  - settings dropdown maybe?
- Add search box to the expanded unranked tray on mobile so I can filter characters by name without scrolling through the whole cast?
- Rank anything
  - use icons or emojis like Infinite Craft does in combination with a simple small LLM (local or something really cheap like Genma 4?)
- Clear tier and clear all characters actions
- "Saved lists" page?
  - Resume/Load button
  - Delete/clear button
  - Look into durable versionning for a stored format?? Or just JSON?
- Dynamic recommendations based on recent shows/anime?
- Custom image generation with GenAI?
  - Separate versions for API fetched and GenAI versions?
  - Hard-coded client-side, pre-generated examples
  - Custom, on-demand generation of items based on GenAI?
  - Generated images are more costly in terms of time and money...
- Custom images upload
- "Fork" a tierlist?
  - What did I mean by this? (lol)
- Use a state management library like Redux/MobX/Zustand (if needed)
  - Jotai?
- Progressive Web App?
