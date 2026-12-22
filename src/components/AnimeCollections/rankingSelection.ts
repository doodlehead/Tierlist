import type { UseQueryResult } from "@tanstack/react-query";
import {
  chartBoard,
  seasonBoard,
  type charts,
  type Size,
} from "../../utils/animeBoards";
import type { AnimeSeason } from "../../utils/animeSeasons";
import type { AnimePreviewItem } from "../../utils/animeTitles";
import { getSaveStatus } from "../../saves/storage";
import { useFullSeason, type SeasonResult } from "./useFullSeason";

const fixedSizes = [25, 50, 100];

type BoardId = ReturnType<typeof chartBoard>;

// What the chosen chart or season offers to rank at its current size.
export interface RankingSelection {
  label: string;
  board: BoardId;
  size: Size;
  sizes: { value: Size; disabled?: boolean }[];
  items?: AnimePreviewItem[];
  query: Pick<UseQueryResult, "isFetching" | "isError" | "refetch">;
  // Off while the season tiles show their own loading state.
  showProgress: boolean;
  // Saves made at sizes this season no longer reaches.
  unavailableSaves: { size: Size; board: BoardId }[];
}

export function chartSelection(
  chart: (typeof charts)[number],
  size: number,
  query: UseQueryResult<AnimePreviewItem[]>,
): RankingSelection {
  return {
    label: chart.label,
    board: chartBoard(chart, size),
    size,
    sizes: fixedSizes.map((value) => ({ value })),
    items: query.data?.slice(0, size),
    query,
    showProgress: true,
    unavailableSaves: [],
  };
}

export function useSeasonSelection(
  period: AnimeSeason,
  requestedSize: Size,
  result: SeasonResult,
  open: boolean,
): RankingSelection {
  const first = result.data;
  const total = first?.total ?? Infinity;
  const needsMore = requestedSize === "All" && !!first?.more;
  const full = useFullSeason(period, result, open && needsMore);
  // When the requested size exceeds a shorter season, select the full set.
  const size =
    requestedSize !== "All" && requestedSize > total ? "All" : requestedSize;
  const available = needsMore ? full.data : first?.items;
  return {
    label: `${period.season} ${period.year}`,
    board: seasonBoard(period, size),
    size,
    sizes: [
      ...fixedSizes.map((value) => ({ value, disabled: value > total })),
      { value: "All" },
    ],
    items: size === "All" ? available : available?.slice(0, size),
    query: needsMore ? full : result,
    showProgress: needsMore,
    unavailableSaves: fixedSizes
      .filter((value) => value > total)
      .map((value) => ({ size: value, board: seasonBoard(period, value) }))
      .filter(({ board }) => getSaveStatus(board.mediaId) === "saved"),
  };
}
