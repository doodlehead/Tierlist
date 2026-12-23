# Project history

[index.html](index.html) shows how Tierlist Maker has changed since 2020. Open it in a browser. GitHub only shows its source.

## Add a milestone

A milestone is a change that someone who last saw the app a month ago would notice, or one that later work depends on. Leave out fixes and small polish.

1. Run `pnpm history`. It rebuilds the page and lists the commits since the latest milestone.
2. Add an entry to the last chapter in [milestones.ts](milestones.ts), or start a new chapter when the focus of the work changes. Name the commits. Dates, links, quiet stretches and line counts come from Git. Put smaller commits in `also`, which lists them without an entry.
   Give a new chapter one large picture (`lead`). A milestone only needs its own (`shot`) when it shows something the text can't.

3. Take the screenshot:

   ```sh
   pnpm history:shot share-links /tv/2993   # any address in the app
   pnpm history:shot board-2027-01          # the sample ranking
   ```

   For a dialog or menu, save your own 1280 × 800 WebP in `shots/`.

4. Run `pnpm history` again and commit the result.

The timeline at the top needs no upkeep. `build.ts` reads every commit from Git, and [timeline.js](timeline.js) plans the route. A break of more than 45 days starts a new stop.

Also in `milestones.ts`:

- `versions`: add one when the board looks different, using the sample ranking.
- `lanes`: update when a data source or main tool changes.
- `wishes`: fill in the commit when an idea from 2020 is built.

Name commits that are on `master`, so squash or rebase first. The build stops if it can't find one.
