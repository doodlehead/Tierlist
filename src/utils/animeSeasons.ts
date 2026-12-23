export const seasons = ["winter", "spring", "summer", "fall"] as const;

export interface AnimeSeason {
  year: number;
  season: (typeof seasons)[number];
  continuing: boolean;
}

export const firstSeasonYear = 1917;
// Next year's early announcements are already listed.
export const lastSeasonYear = () => new Date().getFullYear() + 1;

export function currentSeason(): AnimeSeason {
  const now = new Date();
  return {
    year: now.getFullYear(),
    season: seasons[Math.floor(now.getMonth() / 3)],
    continuing: false,
  };
}

// Past seasons are historical catalogs that rarely change.
export function isPastSeason({ year }: AnimeSeason) {
  return year < new Date().getFullYear();
}
