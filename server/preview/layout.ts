export const cardWidth = 1200;
export const cardHeight = 630;

export const tileGap = 6;
export const rowGap = 6;
export const rowPadding = 4;

const maxTile = 200;
// Smaller faces are hard to make out, and each one is another download.
const smallTile = 60;
// Only for rankings with many tiers, since seven don't fit otherwise.
const minTile = 38;
// Below this, empty tiers would take room that portraits need.
const roomyTile = 100;

export interface Tier<Item> {
  name: string;
  color: string;
  items: Item[];
}

export interface FittedRow<Item> extends Tier<Item> {
  // How many items were left out.
  hidden: number;
  height: number;
}

interface Box {
  width: number;
  height: number;
  // How tall a tile is for its width.
  ratio: number;
}

export const labelWidth = (tile: number) => Math.max(tile, 84);

const perLine = (tile: number, width: number) =>
  Math.floor(
    (width - labelWidth(tile) - 2 * rowPadding + tileGap) / (tile + tileGap),
  );

const rowHeight = (lines: number, tileHeight: number) =>
  lines * (tileHeight + tileGap) - tileGap + 2 * rowPadding;

const rowsHeight = (lines: number[], tileHeight: number) =>
  lines.reduce(
    (sum, count) => sum + rowHeight(count, tileHeight),
    (lines.length - 1) * rowGap,
  );

// Shares out any height that is left, within reason.
function rowHeights(lines: number[], tileHeight: number, height: number) {
  const spare = (height - rowsHeight(lines, tileHeight)) / lines.length;
  const extra = Math.max(0, Math.min(spare, tileHeight * 0.3));
  return lines.map((count) => rowHeight(count, tileHeight) + extra);
}

function largestTile<Item>(
  tiers: Tier<Item>[],
  { width, height, ratio }: Box,
  smallest: number,
) {
  for (let tile = maxTile; tile >= smallest; tile -= 2) {
    const lines = tiers.map(({ items }) =>
      Math.max(1, Math.ceil(items.length / perLine(tile, width))),
    );
    if (rowsHeight(lines, tile * ratio) <= height) return tile;
  }
}

// Fits a ranking of any size into the box, with portraits as large as possible.
export function fitTiers<Item>(all: Tier<Item>[], box: Box) {
  const ranked = all.filter(({ items }) => items.length);
  // A short ranking keeps some empty tiers, so it still looks like a tier list.
  let kept = ranked;
  for (const tier of all) {
    if (tier.items.length) continue;
    const next = all.filter((other) => other === tier || kept.includes(other));
    if (!largestTile(next, box, roomyTile)) break;
    kept = next;
  }

  const lineCounts = (tile: number) =>
    kept.map(({ items }) =>
      Math.max(1, Math.ceil(items.length / perLine(tile, box.width))),
    );
  const fits = largestTile(kept, box, smallTile);
  if (fits) {
    const tileHeight = fits * box.ratio;
    const heights = rowHeights(lineCounts(fits), tileHeight, box.height);
    return {
      tile: fits,
      rows: kept.map((tier, index): FittedRow<Item> => ({
        ...tier,
        hidden: 0,
        height: heights[index],
      })),
    };
  }

  // Too many to show. Find a size that fits every tier on at least one line,
  // then shorten the longest tiers.
  let tile = smallTile;
  const oneEach = kept.map(() => 1);
  while (tile > minTile && rowsHeight(oneEach, tile * box.ratio) > box.height)
    tile--;
  const tileHeight = tile * box.ratio;
  const count = perLine(tile, box.width);
  const lines = lineCounts(tile);
  while (rowsHeight(lines, tileHeight) > box.height && lines.length > 1) {
    const longest = Math.max(...lines);
    if (longest > 1) lines[lines.lastIndexOf(longest)]--;
    else lines.pop();
  }
  const heights = rowHeights(lines, tileHeight, box.height);
  const rows = lines.map((line, index): FittedRow<Item> => {
    const tier = kept[index];
    const height = heights[index];
    const room = line * count;
    if (tier.items.length <= room) return { ...tier, hidden: 0, height };
    // The last space says how many more there are.
    const items = tier.items.slice(0, room - 1);
    return { ...tier, items, hidden: tier.items.length - items.length, height };
  });
  return { tile, rows };
}
