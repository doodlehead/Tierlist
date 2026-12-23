import type { CharacterDragItem } from "../../utils/common";

const collator = new Intl.Collator(undefined, { numeric: true });

// Sorting only changes how the tray is shown. The board keeps its own order, so
// Default always brings it back and sorting never counts as an unsaved change.
export function sortTray(
  items: CharacterDragItem[],
  sort: string,
  favorites?: Map<number, number>,
  // How a gacha game's own sort compares its characters.
  compare?: (a: CharacterDragItem, b: CharacterDragItem) => number,
) {
  if (compare) return [...items].sort(compare);
  if (sort === "alphabetical")
    return [...items].sort((a, b) => collator.compare(a.name, b.name));
  if (sort === "favorites" && favorites) {
    const count = ({ id }: CharacterDragItem) => favorites.get(id) ?? 0;
    return [...items].sort((a, b) => count(b) - count(a));
  }
  return items;
}

// Applies a drag on the sorted tray to the board's own order.
export function keepOrder(
  items: CharacterDragItem[],
  shown: CharacterDragItem[],
) {
  const rest = new Map(shown.map((item) => [item.id, item]));
  const kept = items.flatMap(({ id }) => {
    const item = rest.get(id);
    rest.delete(id);
    return item ?? [];
  });
  return [...kept, ...rest.values()];
}

const simplify = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Matches words in any order, since anime names put the family name first.
export function matchesFilter(name: string, filter: string) {
  const text = simplify(name);
  return simplify(filter)
    .split(/[\s,]+/)
    .every((word) => text.includes(word));
}
