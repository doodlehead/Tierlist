# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Fans want to rank characters quickly and share the result with friends. Creators make rankings for an audience. Both need a chart that makes sense to someone who never saw the editing session.

## Product Purpose

Turn an opinion about a cast into a shareable tier list. Success means someone can find a title, rank its characters, and download an image without creating an account or collecting character images by hand.

## Positioning

The starting point is a title search. Selecting a TV show, anime, or manga loads its available cast directly into the ranking board. Protect that shortcut when adding new ways to build a list. Gacha games skip the search, since there are few enough to pick from directly.

## Operating Context

People choose a media type, search for a title, and select a result. They move characters from the unranked pool into tiers, with higher tiers indicating a higher rank. They can change their minds, save a board in the current browser, or export an image to share elsewhere.

## Capabilities and Constraints

- TVMaze supplies TV casts. Tenrai supplies anime and manga characters. Distinguish a title with no available characters from a failed request, and let users retry failed requests.
- Gacha games are a fixed set, because no provider covers them all. Their rosters ship with the app and come from community databases, so new characters appear after a refresh. Each game sorts and filters by its own mechanics, in its own words. Leave out anything that is only opinion, such as another site’s tier ratings.
- Gacha boards can take on the look of their game. It is off until someone turns it on, it only changes how the board looks, and it never uses the games’ artwork beyond the portraits and symbols in the rosters.
- For any other category, an AI model writes the list and Wikipedia supplies pictures. Lists can have gaps, so users can add, rename, and remove items. An item without a fitting picture shows its name instead.
- Users can add, rename, reorder, and remove tiers. Removing a tier keeps its characters available.
- Saves belong to a media type and title in the current browser. Keep older saves readable and confirm before loading over unsaved edits.
- Ranking and image export must remain available without an account.

## Brand Commitments

Use **Tierlist Maker** as the public name. The existing RankMaster header and Tierlist Creator manifest are older labels.

## Evidence on Hand

- `images/README/GameOfThronesTierlistExample.png` shows an example ranking.
- `tests/fixtures.ts` provides repeatable sample casts. `tests/board.spec.ts` covers board interactions, save compatibility, and image downloads with mocked provider responses.

## Product Principles

1. Get people from a title to their first ranking decision with as little setup as possible.
2. Make revisions easy. Preserve the user's work as they rearrange tiers and return to saved lists.
3. Treat the exported chart as a finished result. Friends and viewers should be able to understand the ranking from the image alone.

## Accessibility & Inclusion

Preserve mouse, touch, and keyboard workflows. Keep alternatives to dragging, including tap assignment on narrow screens and keyboard selection in quick assign. When a keyboard user moves a tier, focus follows it.
