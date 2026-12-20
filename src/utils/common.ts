export enum SearchType {
  TVshow = "TVshow",
  Anime = "Anime",
  Manga = "Manga",
  Game = "Game",
}

export interface ResultItem {
  id: number;
  label: string;
  imageUrl: string;
}

export type { CharacterDragItem } from "./characterSchema";

export interface SnackbarMessage {
  text: string;
  severity: "error" | "warning" | "info" | "success";
}
