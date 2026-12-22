import type { AnimeSeason } from "./animeSeasons";
import { capitalize } from "./common";

export type Size = number | "All";

export const charts = [
  { id: "rated", label: "Highest rated" },
  { id: "popular", label: "Most popular" },
] as const;

// Collection saves use these IDs as storage keys. Keep them stable, and keep
// parseCollectionId in step with them.
export function chartBoard(
  { id, label }: (typeof charts)[number],
  size: number,
) {
  return {
    mediaId: `anime-chart-${id}-${size}`,
    title: `${label} anime · Top ${size}`,
  };
}

export function seasonBoard(
  { season, year, continuing }: AnimeSeason,
  size: Size,
) {
  return {
    mediaId: `anime-season-${year}-${season}-${
      continuing ? "inclusive" : "premieres"
    }-${size}`,
    title: `${capitalize(season)} ${year} Anime${
      continuing ? "" : " Premieres"
    }${size === "All" ? "" : " · Top " + size}`,
  };
}

const chartPattern = /^anime-chart-(rated|popular)-(\d+)$/;
const seasonPattern =
  /^anime-season-(\d{4})-(winter|spring|summer|fall)-(inclusive|premieres)-(\d+|All)$/;

export function parseCollectionId(mediaId: string) {
  const season = seasonPattern.exec(mediaId);
  if (season) {
    const [, year, name, filter, size] = season;
    return seasonBoard(
      {
        year: Number(year),
        season: name as AnimeSeason["season"],
        continuing: filter === "inclusive",
      },
      size === "All" ? size : Number(size),
    );
  }
  const chart = chartPattern.exec(mediaId);
  const option = charts.find(({ id }) => id === chart?.[1]);
  if (chart && option) return chartBoard(option, Number(chart[2]));
}
