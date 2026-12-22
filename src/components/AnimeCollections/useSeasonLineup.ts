import { useEffect } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  firstSeasonYear,
  lastSeasonYear,
  seasons,
  type AnimeSeason,
} from "../../utils/animeSeasons";
import { prefetchSeason, seasonPreviewQuery } from "../../utils/animeQueries";

// Loads the selected season, plus the rest of its year while By season is open.
// Results follow the order of `seasons`.
export function useSeasonLineup(period: AnimeSeason, open: boolean) {
  const queryClient = useQueryClient();
  const { year, continuing } = period;
  const lineup = useQueries({
    queries: seasons.map((season) => ({
      ...seasonPreviewQuery({ ...period, season }),
      enabled: open || season === period.season,
    })),
  });
  const ready = !!lineup[seasons.indexOf(period.season)].data;
  const settled = lineup.every((entry) => !entry.isFetching);

  // Have the rest of the year ready before By season opens.
  useEffect(() => {
    if (open || !ready) return;
    for (const season of seasons)
      void prefetchSeason(queryClient, { year, season, continuing });
  }, [open, ready, year, continuing, queryClient]);

  // Prefetch adjacent years after the active year settles, prioritizing the
  // previous year since users usually browse backward.
  useEffect(() => {
    if (!open || !settled) return;
    const adjacentYears = [year - 1, year + 1].filter(
      (adjacent) => adjacent >= firstSeasonYear && adjacent <= lastSeasonYear(),
    );
    const timer = window.setTimeout(() => {
      for (const adjacent of adjacentYears)
        for (const season of seasons)
          void prefetchSeason(queryClient, {
            year: adjacent,
            season,
            continuing,
          });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [open, settled, year, continuing, queryClient]);

  return lineup;
}
