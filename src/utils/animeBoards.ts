import type { AnimeSeason } from "./Tenrai";

// Collection saves use these IDs as storage keys. Keep them stable.
export type Size = number | "All";

export const charts = [
  { id: "rated", label: "Highest rated" },
  { id: "popular", label: "Most popular" },
] as const;

export function chartBoard(
  { id, label }: (typeof charts)[number],
  size: number
) {
  return {
    mediaId: `anime-chart-${id}-${size}`,
    title: `${label} anime · Top ${size}`,
  };
}

export function seasonBoard(
  { season, year, continuing }: AnimeSeason,
  size: Size
) {
  const label = season[0].toUpperCase() + season.slice(1);
  return {
    mediaId: `anime-season-${year}-${season}-${
      continuing ? "inclusive" : "premieres"
    }-${size}`,
    title: `${label} ${year} Anime${continuing ? "" : " Premieres"}${
      size === "All" ? "" : " · Top " + size
    }`,
  };
}
