export enum SearchType {
  TVshow = "TVshow",
  Anime = "Anime",
  Manga = "Manga",
}

export interface ResultItem {
  id: number;
  label: string;
  imageUrl: string;
}

export interface CharacterDragItem {
  id: number;
  name: string;
  imageUrl: string;
  actor?: string;
}

export interface SnackbarMessage {
  text: string;
  severity: "error" | "warning" | "info" | "success";
}
