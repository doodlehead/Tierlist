import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { AnimeSeason } from "../../utils/animeSeasons";
import { getFullSeason, type SeasonPreview } from "../../utils/animeTitles";

export type SeasonResult = UseQueryResult<SeasonPreview>;

// Browsing the lineup and ranking All share the same remaining pages.
export function useFullSeason(
  period: AnimeSeason,
  result: SeasonResult,
  enabled: boolean,
) {
  const first = result.data;
  return useQuery({
    queryKey: ["anime-season-all", period, result.dataUpdatedAt],
    // The preview and the ranking can watch the same season at once. A skipToken
    // from the idle one would replace the loader that the other one needs.
    queryFn: ({ signal }) => getFullSeason(period, first!, signal),
    enabled: enabled && !!first?.more,
  });
}
