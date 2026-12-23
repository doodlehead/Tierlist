export enum SearchType {
  TVshow = "TVshow",
  Anime = "Anime",
  Manga = "Manga",
  Game = "Game",
  Gacha = "Gacha",
}

// How each type reads in a sentence.
export const categories: Record<SearchType, string> = {
  [SearchType.Game]: "games",
  [SearchType.Gacha]: "gacha games",
  [SearchType.TVshow]: "TV shows",
  [SearchType.Anime]: "anime",
  [SearchType.Manga]: "manga",
};

export interface ResultItem {
  id: number;
  label: string;
  imageUrl: string;
  // Tells titles with the same name apart, such as "2005 · NBC".
  detail?: string;
}

export type { CharacterDragItem } from "./characterSchema";

export interface SnackbarMessage {
  text: string;
  severity: "error" | "warning" | "info" | "success";
  // Such as Undo.
  action?: { label: string; onClick: () => void };
}

export const MISSING_IMAGE_PLACEHOLDER =
  "https://static.tvmaze.com/images/no-img/no-img-portrait-clean.png";

export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

// Preserve provider order while keeping drag and save IDs unique.
export function uniqueById<T extends { id: number }>(items: T[]) {
  const seen = new Set<number>();
  return items.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
