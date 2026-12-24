---
name: "Tierlist Maker"
description: "A collector album for finding casts and ranking characters."
colors:
  album-cream: "#f6f6ec"
  sheet: "#fffefa"
  ink: "#103d3c"
  hint: "#49645e"
  divider: "#bfccc0"
  mint: "#19dabb"
  focus-teal: "#007864"
  file-tab: "#dce8de"
  cast-tray: "#e1ece2"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(34px, 4vw, 52px)"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.04em"
  board-title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(30px, 4vw, 46px)"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.04em"
  section:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    letterSpacing: "-0.035em"
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "18px"
  action:
    fontFamily: "DM Sans, sans-serif"
    fontWeight: 750
  portrait-label:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.2
rounded:
  search-button: "7px"
  tile: "8px"
  control: "10px"
  cover: "12px"
  search: "13px"
  tray: "15px"
  dialog: "16px"
spacing:
  portrait-gap: "6px"
  row-gap: "8px"
  workspace-gap: "24px"
  tray-inset: "16px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: "42px"
  button-outline:
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: "42px"
  search:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.search}"
    height: "72px"
    padding: "8px 8px 8px 21px"
  button-search:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    typography: "{typography.action}"
    rounded: "{rounded.search-button}"
    width: "126px"
  file-tab:
    backgroundColor: "{colors.file-tab}"
    textColor: "{colors.ink}"
    rounded: "13px 13px 0 0"
    height: "46px"
    padding: "0 16px"
  file-tab-selected:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.ink}"
    rounded: "13px 13px 0 0"
    height: "46px"
  title-cover:
    backgroundColor: "{colors.file-tab}"
    rounded: "{rounded.cover}"
  character-tile:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    typography: "{typography.portrait-label}"
    rounded: "{rounded.tile}"
    width: "84px"
    height: "116px"
  cast-tray:
    backgroundColor: "{colors.cast-tray}"
    rounded: "{rounded.tray}"
    padding: "{spacing.tray-inset}"
    width: "312px"
  tier-row:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.cover}"
---

# Design System: Tierlist Maker

## Overview

**Creative North Star: "Collector Album"**

Cream paper, teal ink and mint file tabs give the interface the feel of an album laid open. Illustrated covers invite a choice. On the ranking board, square portraits and color-coded ranks keep the cast at the center of the page.

**Key Characteristics:**

- Warm paper and fine divider lines.
- Fraunces for page titles and DM Sans for controls, captions and status.
- Inset cover frames and gently lifted artwork.
- A pale green cast tray with a live mint count.

## Colors

Cream, off-white and pale greens form the working surfaces. Deep teal keeps actions and text legible among the illustrated covers and tier colors.

### Primary

- **Deep teal ink** anchors the masthead, primary buttons, search border and portrait tiles.
- **Focus teal** marks keyboard focus and portrait hover.

### Secondary

- **Bright mint** identifies the selected media type, the remaining cast count, the saved lists count and the masthead mark.
- **File tab green** backs inactive media controls and empty cover frames.
- **Cast tray green** groups the unranked portraits.

### Neutral

- **Album cream** fills the page and export background. **Sheet** fills the search field, tier rows and dialogs.
- **Muted teal** supports placeholder text, instructions and board status. **Divider green** rules off sections and outlines tier rows.

Dark mode keeps the same roles on deep teal: a `#101c1d` page, `#1b2c2d` sheet, `#203636` tray and `#293e3e` controls, with `#f2f6ec` text and `#60e4c9` primary buttons. Bright mint still marks selections. Exported images follow the active mode.

**The Rank Color Rule.** Apply customizable tier colors to the rank label at the start of the row. Keep the portrait drop area on the sheet surface.

## Typography

Use Fraunces 700 for the centered search headline and left-aligned board title. The search headline reaches 52px and the board title reaches 46px. At 850px and below, the search headline uses `clamp(24px, 7.5vw, 34px)`.

DM Sans carries the interface. Gallery headings use 24px at weight 800, stepping down to 20px on narrow screens. Supporting intro copy uses 19px and search input text uses 18px. Both use 16px on narrow screens. Controls use sentence case and a weight of 750 for Material UI buttons. Portrait captions use 12px at weight 700 and may occupy two lines. Oswald appears in selected cover illustrations.

## Layout

The masthead and content use 92% of the viewport width with limits of 1200px and 1120px respectively. Center the 720px search unit. The cover gallery uses six columns with gaps of 30px between rows and 20px between columns, three columns at 950px and below, and two at 530px and below with 20px and 14px gaps. The gallery heading extends into a fine rule along the remaining width.

On the board, the ranking area and sticky 312px cast tray share the page with a 24px gap. A handle in the gap resizes the tray from 232px to 55% of the workspace. The tray precedes the rows in source order for keyboard navigation and occupies the right column visually. At 850px and below, place the tray above the rows in a single column. Portraits wrap on a 6px gap. The portrait dimension sets the tier label width and changes from 84px to 48px at 650px and below and on short landscape touchscreens. Anime covers are 1.4 times as tall as they are wide and use a 68px width at 850px and below. Image export uses a fixed 1100px surface with 30px padding and 100px portraits. Leave the tray out unless Unranked is checked in Download options. It then follows the tiers and displays its full contents.

## Elevation & Depth

- **Cover resting shadow** uses `0 5px 9px #12373220`.
- **Cover lift** uses `0 10px 15px #12373230` and a 5px rise on hover or visible focus. Both changes use 200ms ease-out and respect reduced motion.
- **Board title entry** settles into place from 6px above at 65% opacity over 220ms with `cubic-bezier(0.2, 0.9, 0.3, 1)`. This animation runs when the board opens and the user allows motion.
- **Opening a board** grows the chosen cover or collection tile into the unranked tray over 360ms with `cubic-bezier(0.45, 0.05, 0.1, 1)`. The picker fades out in 110ms and the tiers fade in around the tray. Back reverses it. While a cast loads, the chosen cover stays lifted above a progress bar and the other covers dim to 50%. Resumed lists skip this, since the closing panel already reveals the board. With reduced motion the two views cross-fade in place.
- **Saving a list** puts it away. The Save icon redraws as a check for 1.6s on every save. The first save of a title also lifts a 54px copy of the ranking, in its own tier colors, off the Save button and into the Saved lists count over 600ms, on the same curve as opening a board. The count ticks over as it lands. With reduced motion nothing travels and the new count fades in.
- Tier rows gain definition through a 1px divider border. The cast tray uses a tonal fill.

## Shapes

The 5:7 title covers use 12px corners and a 1px translucent white frame inset by 6px. File tabs have rounded top corners and sit directly on the outlined search field. Portrait tiles use 8px corners. The tray and dialogs use 15px and 16px corners respectively.

## Components

- **Buttons.** The solid ink button anchors Search and Download. Download joins an icon button that opens its options. Outlined buttons cover Share, Save and Add tier. At 430px and below the toolbar drops its icons so it stays on one row. Utility actions use text buttons. Material UI buttons have a 42px minimum height. Keyboard focus uses a 3px teal outline with a 3px offset.
- **Masthead actions.** App-wide buttons sit at the right: How it works as a text button, Saved lists, then the color mode icon. Saved lists is the only filled one, in file tab green with 13px corners, a solid bookmark and its count in a mint chip. With nothing saved, the bookmark is an outline and the chip is gone. All of them stay put on every page, including boards and shared rankings. At 650px and below it reads Saved, and at 365px and below it becomes a bookmark with the count. How it works shrinks to its question mark at 480px and below. Keep these out of the centered picker column.
- **Segmented choices.** A file tab green track with 4px padding and 13px corners holds equal options with 10px corners and a 44px minimum height. Mint fills the selection. Use it for the ranking mode and download settings.
- **Media search.** Five file tabs choose the media type. At 560px and below they drop their icons, and at 480px and below Gacha games shortens to Gacha. Mint fills the selected tab, and the others deepen to `#c7e4d7` on hover. Changing type keeps the typed title and repeats the search. A 2px ink border groups the icon, field and submit button. The whole field gains a 3px teal outline on focus. An inline alert handles short queries. Provider errors use an alert with Retry. Gacha games has no search field, because all of its games are already on the page. Its tabs rest on a 2px ink line, the covers move up, and a search typed for another type waits until that tab is chosen again. Bring the field back once the list passes 12 games, which is two rows on wide screens.
- **Title cards.** The artwork, inset frame and caption form one button. Suggested TV covers can use CSS illustrations. Keep these flat: two or three solid colors, one large geometric motif, and lettering that nearly fills the inset frame. Other cards use provider art with a pale fallback surface. The title caption remains visible when an image fails. Search results add a quiet 14px line with the year and network or format, so titles with the same name can be told apart.
- **Collection tiles.** Anime charts and seasons use a sheet tile with a 2px divider border and a fan of three covers. With a mouse, hover or keyboard focus fans out up to five smaller covers and the preview card. Touch and narrow tiles keep the three covers and show a quiet “Show preview” button under the label. Hover, focus and selection turn the border focus teal, and selection fills the tile with cast tray green. While covers load, three opaque card placeholders hold the fan’s shape. The covers then fade in as a set over 180ms. When the year changes, the previous covers stay at 45% opacity until the new set is ready.
- **Collection preview.** A wall of covers sits beside a panel with the chosen title. Covers stay between about 78px and 90px wide, so extra width adds columns, and phones keep five. Landscape windows put the panel on the left. Portrait windows up to 1080px, and all windows up to 640px, put it across the top and use the height of the screen, up to 870px, or 1100px for lists over 30 titles. Each detail keeps a fixed place, so nothing moves between titles.
- **Tier row.** A colored rename and reorder label anchors a wrapping drop area with a settings button at the end. The label uses 28px for short ranks and 15px for longer names. Label text switches between dark ink and white based on contrast against the selected color. Reordering uses visible chevrons, a grab cursor and a pressed state.
- **Cast tray and character tiles.** The tray groups unranked characters and reports the remaining count in mint. Show “Scroll for more” beside the count when the portrait area overflows. Casts over 12 add a name filter and a sort menu under the hint, 40px tall with a mouse and 44px on touch. Sorting changes only the view, and Default restores the original order. Portraits use square crops with a name beneath, set directly on the ink tile, and a teal hover and focus outline. A portrait can open the assignment menu or be dragged to a tier.
- **Roster filters.** Gacha boards add up to two rows of toggles under the tray's sort menu, for the choices players switch between most. They use the game's own symbols at up to 36px (44px on touch) on a translucent sheet fill, and mint fills a selection, at least 3px wide around a colored symbol. White symbols take the text color, while elements keep their colors on an ink ground. Options that would show nobody lose their fill and turn to the hint color. Phones keep the first row, which scrolls away in an expanded tray while the header stays. A Filters button beside the hint opens every choice with its count, in a 440px panel beside the tray or a sheet over the bottom 58% on narrow screens. The tray stays in view and updates with each choice, and its count reads “7 of 125”. Choices without a toggle in the tray appear there as removable mint chips. Anyone the filters or name search hide stays out of downloads too, unless someone checks Filtered out under Unranked in the download options.
- **Theme switch.** Gacha boards have one opposite Back, 224px by 58px (201px wide on phones, where Back drops its destination). Each is an object that players of the game know, and working it turns the look on: a wishing star, a ticket, a television, a resonance node, a summoning crystal, a zipped bag, a halo and a steel gate. It carries its own colors, so it stands out on the app’s ground and fits the game’s. The first line names the theme, such as “Genshin theme”, and the second says what to do, then what happened. The object stirs once shortly after the board opens, and again on hover and focus. The change to the page grows out of the object in a shape that belongs to it. With reduced motion, nothing moves.
- **Game themes.** The theme switch gives a gacha board the look of its game, and one choice covers every game. The layout, spacing and copy stay the same, while the ground, lettering, panels, buttons, rows, cards and dialogs change, in light and dark. These looks sit outside this palette and type scale. Each one maps its colors to the shared tokens in `src/gameStyles/base.css`, which keep text at 4.5:1 or better, and tier labels still follow the color someone picked. Symbols and rarity appear on the cards as the game shows them. The moving ground stays behind everything, stops in a hidden tab, and stays still for people who prefer less motion, who also skip the transition and the top tier flourish. All ornament is original CSS, SVG and canvas, never game artwork. Downloads carry the look on a still ground.
- **Download options.** A preview of the actual file sits beside segmented choices on the file tab green, with mint marking each selection. The file size and dimensions sit with the actions. While a new preview is drawn, the last one fades and a small card over it counts the progress. Quick changes finish before the card appears. On narrow screens the dialog fills the viewport and the preview moves to the top.
- **Save status.** A 28px line under the board’s buttons always keeps its space, so the board never shifts while someone ranks. It says how the board relates to its save, with a Discard text button for unsaved changes.
- **Saved ranking banner.** When a title already has a save, a full-width sheet strip with a divider border offers Resume and Start fresh, as the collections footer does. Resume appears nowhere else on the board.
- **Saved lists.** A side panel up to 460px wide lists saves on the sheet surface, separated by divider lines. Each row pairs a 60px cover with its progress and actions. It slides over whatever page is open. Resuming another list from a board with unsaved changes asks first, above the panel, so Cancel returns to the list.
- **Crash message.** When the board or first screen fails to render, an error alert with a Reload action takes its place and the masthead stays. On a board, Back still works, and the alert says when unsaved changes are kept.
- **Shared ranking.** A shared link opens a read-only copy of the tiers at full width, with no tray or tier controls. The solid button is Make your own. A muted line under the title counts anything unranked or no longer available.
- **Source credit.** One 13px muted line at the foot of the picker links to every data provider. It stays the same for all media types, names the gacha sources in a second sentence, and rests at the bottom of tall windows, at least 64px below the picker. TVmaze’s licence requires its link.
- **Dialogs.** Material UI dialogs place the title and content on the sheet surface, with actions grouped at the end. Confirmations name the action on the button, such as Replace or Discard, and start focus on Cancel. Leaving with unsaved changes offers Cancel, Discard and Save.

## Do's and Don'ts

### Do:

- **Do** use mint for the selected media control and remaining count.
- **Do** share the portrait dimension with the tier labels so the board scales together.
- **Do** keep interaction feedback visible with a focus outline.

### Don't:

- **Don't** spread a tier's fill across its portrait area.
- **Don't** carry the sticky tray into the narrow or export layout.
