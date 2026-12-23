---
version: 1
slug: "src-pages-listmaker-tsx"
primary_target: "src/pages/ListMaker.tsx"
related_targets: ["src/components/Tierlist/Tierlist.tsx"]
---

# Tierlist Maker
Mode: Operate. Fans and creators rank casts and export charts. Preserve all providers, saves and input methods.

## Direction contract
THESIS: A collector album opens directly to the titles and characters people can sort.

OWN-WORLD: Cream paper for fans using phones in daylight, deep teal ink, bright mint file tabs, Fraunces and DM Sans, inset cover frames.

STORY: Search or choose a cover, move portraits into tiers, then save or share. A lifted cover settles into a selected cast and the remaining count updates on placement.

FIRST VIEWPORT: 1200px masthead, centered 72px title, 720px tabbed search, six illustrated covers across 1120px. On the board keep the cast beside tiers or above on phones.

FORM: Collector album, third grounded candidate, seed:7484f2663b83c78a.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Opening transition
The chosen cover or collection grows into the unranked tray, and Back shrinks the
tray into it at the same scroll position. The board ignores clicks and touches
until the transition ends, so it stays under 400ms.

## Saved lists extension
Operate. A quiet Saved button with a count sits beside the ranking mode switch
on the start page and stays off the board. It opens a side panel over the
current search, newest save first. Each row shows its cover, progress and age,
and can resume, preview its ranked tiers in place, or be deleted with Undo.
Unreadable saves stay listed so they can be removed. Resumed boards return to
the panel.

## Export options extension
Operate. Download image stays a single click and always creates a medium-size
JPEG. A joined options button opens a dialog with a preview of the actual file
beside plain choices for file type, quality, image size and what to include.
The exact dimensions and file size update with each choice. Quality gives way
to a note for PNG. Choices last until the page reloads. On phones the dialog
fills the screen with the preview first and Download always in reach.

## Rank anything extension
Operate. "Anything" is the third ranking mode, and Characters stays the default.
Typing a category or choosing one of six ideas opens the board with every item
unranked. There is no review step, because the board itself can add, rename and
remove items. One line says that AI makes the lists. Every failure offers an
empty list, so nobody gets stuck.
A tile without a picture becomes a card that shows its name. It keeps the size of
a picture tile, and the text shrinks or hyphenates to fit. Tiles on these boards
are 60px wide on phones, so that names stay readable. A wrong picture is worse than none, so ambiguous names and lists of
ideas stay as text. Logos fit whole on a light ground. Photos fill the tile.
FORM: seed: none (pinned) "Straight to the board", "The name, set large",
"Include share links", "Build it".

## Gacha roster filters extension
Operate. Players narrow a roster the way their game does, rank that slice, then
switch to the next one. Frequency is high, so the slice they change most (the
element, the class, the burst) stays on show in the tray. Everything else waits
one step away. Untouched: other media types, saves, share links and exports.
THESIS: The tray speaks each game's own language, in the order that game uses.
OWN-WORLD: Existing tray, sheet and mint selection. The games' own symbols take
the theme's ink, so they read as part of the album in light and dark.
STORY: Tap Pyro, see 20 of 125, rank them. The last one says so and offers
everyone back. Filters never change the board's order or count as a change.
FIRST VIEWPORT: Count, hint with a Filters button beside it, find and sort, one
row of symbols, then portraits. The full panel opens beside the tray on desktop
and from the bottom on phones, so the tray updates in view.
FORM: seed: none (pinned) "custom character sorting and filtering mechanics based
on what a player of that game would use and desire and the game's actual
mechanics".
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Custom style extension
Operate, with two authored moments. Every gacha board has a Custom style switch
beside Back. One choice covers every game and stays in the browser. Untouched
while it is off: the normal page, other media types, saves, links and images.
THESIS: Turn it on and the page becomes a menu screen from the game you rank.
OWN-WORLD: Each game keeps its own ground, lettering, panels, buttons, rows,
cards and dialogs, in light and dark. Everything is drawn from scratch in CSS,
SVG and canvas. Only the element and class symbols come from the rosters.
- Genshin Impact: a sky with drifting motes, cream pills, wish card labels.
- Honkai: Star Rail: a star chart, ticket rows with brass dials.
- Zenless Zone Zero: a wall of old TVs, black machine rows, slanted lime keys.
- Wuthering Waves: a night sea of sound waves, diamonds on one resonance line.
- Fate/Grand Order: a summoning circle, gilt trays and metal-framed cards.
- Arknights: a concrete corridor, slabs with a rook, cards cut on the diagonal.
- Blue Archive: glass triangles and halos, leaning keys, a highlighter.
- Nikke: a steel floor or lift shaft, level plates with hazard stripes.
STORY: Flip the switch, the game's own transition closes and opens on the new
look, then rank as before. Someone landing in the top tier gets a short flourish.
Download gives the same look on a still ground.
FIRST VIEWPORT: The board's usual layout, so nothing has to be learned again. Only
the surfaces change. The backdrop stays behind and never competes with portraits.
FORM: seed: none (pinned) "take inspiration from the corresponding game’s UI,
design language, art design, feel", then "Step into the game's menu" and "Match
the game style".
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
BUILD PATH: code-led, although the project default is comps. The looks are drawn
in code from the games' own screens, and no image generation was set up.
