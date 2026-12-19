# Tierlist creator

Create a tierlist for your favourite TV shows, anime or manga. More item types may be added if I can find public APIs for them.

[https://tierlist-fawn.vercel.app/](https://tierlist-fawn.vercel.app/)

## What's a tierlist?

Tierlists are just charts that help visualize the ranking of things.

For example, a quick Game of Thrones tierlist I made with my app. A character higher up vertically in the list means I like them more.

![Game of Thrones tierlist example](images/README/GameOfThronesTierlistExample.png)

<small>P.S. the chart above only considers seasons 1-7. :wink: </small>

## Implementation details

- Built using Typescript and React + Vite
- Deployed using Vercel
- Component library: [material-ui](https://material-ui.com/)
- TV show data fetched from [TVMaze's API](https://www.tvmaze.com/api)
- Anime and manga data fetched from [Tenrai's API](https://api.tenrai.org/documentation)

## Features

- Add, remove, rename and reorder tiers
- Prepopulate and rank characters from tv shows, anime or manga using the search feature
- Save your tierlist for a particular show to your browser to come back and edit it later
- Export and download the tierlist as an image so you can share it

## Browser tests

Use Node 24 and pnpm 12.30.1 to match CI. From the project root, run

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

- Remove the manga filter and its bundled ID list.
- Remove enums because they're clunky
- More modern component library and styling, it's looking dated...
  - Use Tailwind CSS?
  - Shadcn?
- Manage/delete old localStorage data? Have a delete button?
- Show more/pagination for searches?
- Better project structuring?
- Refactor `ListMaker` because it's getting big?

## Future features/changes

- FAQ/Guide

- Character pool sorting/filtering?
  - Alphabetical
  - **main/supporting toggle**
- Image export options (size/resolution, compression?)
- Settings panel (more customization that is off by default)
  - Custom tier color coding?
  - Custom tier naming?
- Clear tier and clear all characters actions
- "Saved lists" page?
  - Resume/Load button
  - Delete/clear button
  - Look into durable versionning for a stored format?? Or just JSON?
- Dynamic recommendations based on recent shows/anime?
- Customizable appearance of the list
- Fast tier assignment using right-click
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
- Continuous deployment?
