import {
  skipToken,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { AnimeSeason } from "../utils/Tenrai";
import { getFullSeason, type getSeasonPreview } from "../utils/media";

export type SeasonResult = UseQueryResult<
  Awaited<ReturnType<typeof getSeasonPreview>>
>;

// Browsing the lineup and ranking All share the same remaining pages.
export function useFullSeason(
  period: AnimeSeason,
  result: SeasonResult,
  enabled: boolean
) {
  const first = result.data;
  return useQuery({
    queryKey: ["anime-season-all", period, result.dataUpdatedAt],
    queryFn:
      enabled && first?.more
        ? ({ signal }) => getFullSeason(period, first, signal)
        : skipToken,
  });
}
