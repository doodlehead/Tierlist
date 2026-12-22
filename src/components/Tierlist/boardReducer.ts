import type { CharacterDragItem } from "../../utils/common";
import { defaultTierColor, defaultTiers } from "./constants";

export interface BoardTier {
  id: number;
  name: string;
  color: string;
  items: CharacterDragItem[];
}

export interface Board {
  tiers: BoardTier[];
  unranked: CharacterDragItem[];
}

export type TierEdit =
  | { type: "add"; name: string; color: string; position: number }
  | { type: "color"; id: number; color: string }
  | { type: "rename"; id: number; name: string }
  | { type: "move"; id: number; position: number }
  | { type: "delete"; id: number };

export type TierAction = Exclude<TierEdit["type"], "add">;

// Character actions use null for the unranked pool. Tier IDs stay stable
// when rows move, while positions describe the current display order.
type BoardAction =
  | TierEdit
  | { type: "load"; board: Board }
  | { type: "sortTiers"; tiers: BoardTier[] }
  | {
      type: "sortCharacters";
      tierId: number | null;
      items: CharacterDragItem[];
    }
  | { type: "assign"; characterId: number; tierId: number | null };

// Anime title boards swap the last tier for this one.
const unseenTier = "Haven’t seen";

export function createBoard(
  characters: CharacterDragItem[],
  anime = false,
): Board {
  const labels = anime
    ? [...defaultTiers.slice(0, -1), unseenTier]
    : defaultTiers;
  return {
    tiers: labels.map((name, id) => ({
      id,
      name,
      color: name === unseenTier ? "#cfcfcf" : defaultTierColor(id),
      items: [],
    })),
    // Sortable adds flags to its items. Keep them off the cached cast.
    unranked: characters.map((character) => ({ ...character })),
  };
}

export function findCharacterTier(tiers: BoardTier[], characterId: number) {
  return tiers.find((tier) =>
    tier.items.some((item) => item.id === characterId),
  );
}

const sameItems = (a: CharacterDragItem[], b: CharacterDragItem[]) =>
  a.length === b.length && a.every((item, index) => item.id === b[index].id);

// Sortable replaces lists on every press to flag the chosen item, so object
// identity can't tell whether the ranking itself changed.
export function sameRanking(a: Board, b: Board) {
  if (a === b) return true;
  return (
    sameItems(a.unranked, b.unranked) &&
    a.tiers.length === b.tiers.length &&
    a.tiers.every((tier, index) => {
      const other = b.tiers[index];
      return (
        tier.name === other.name &&
        tier.color === other.color &&
        sameItems(tier.items, other.items)
      );
    })
  );
}

export function boardReducer(board: Board, action: BoardAction): Board {
  const { tiers, unranked } = board;
  switch (action.type) {
    case "load":
      return action.board;
    case "add": {
      const id = Math.max(-1, ...tiers.map((tier) => tier.id)) + 1;
      const next = [...tiers];
      next.splice(action.position, 0, {
        id,
        name: action.name,
        color: action.color,
        items: [],
      });
      return { ...board, tiers: next };
    }
    case "color":
    case "rename": {
      const changes =
        action.type === "color"
          ? { color: action.color }
          : { name: action.name };
      return {
        ...board,
        tiers: tiers.map((tier) =>
          tier.id === action.id ? { ...tier, ...changes } : tier,
        ),
      };
    }
    case "move": {
      const index = tiers.findIndex((tier) => tier.id === action.id);
      if (index < 0 || action.position < 0 || action.position >= tiers.length)
        return board;
      const next = [...tiers];
      const [tier] = next.splice(index, 1);
      next.splice(action.position, 0, tier);
      return { ...board, tiers: next };
    }
    case "delete": {
      const removed = tiers.find((tier) => tier.id === action.id);
      if (!removed) return board;
      return {
        tiers: tiers.filter((tier) => tier.id !== action.id),
        unranked: [...unranked, ...removed.items],
      };
    }
    case "sortTiers":
      return { ...board, tiers: action.tiers };
    case "sortCharacters":
      // Sortable reports each side of a drag separately. Replace only the
      // reported list so the second callback preserves the first update.
      if (action.tierId === null) return { ...board, unranked: action.items };
      return {
        ...board,
        tiers: tiers.map((tier) =>
          tier.id === action.tierId ? { ...tier, items: action.items } : tier,
        ),
      };
    case "assign": {
      // Quick Assign supplies both IDs, so we can move the character in one
      // update using the latest board, even if the menu opened earlier.
      const { characterId, tierId } = action;
      const source = findCharacterTier(tiers, characterId);
      const destination = tiers.find((tier) => tier.id === tierId);
      if (source === destination || (tierId !== null && !destination))
        return board;

      const from = source?.items ?? unranked;
      const character = from.find((item) => item.id === characterId);
      if (!character) return board;
      const remaining = from.filter((item) => item !== character);
      const assigned = [...(destination?.items ?? unranked), character];
      return {
        unranked: !source ? remaining : !destination ? assigned : unranked,
        tiers: tiers.map((tier) => {
          if (tier === source) return { ...tier, items: remaining };
          if (tier === destination) return { ...tier, items: assigned };
          return tier;
        }),
      };
    }
  }
}
