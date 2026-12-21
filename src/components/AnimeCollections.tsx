import { useContext, useEffect, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowForward from "@mui/icons-material/ArrowForward";
import CollectionTile from "./CollectionTile";
import CollectionPreview from "./CollectionPreview";
import { seasons, type AnimeChart, type AnimeSeason } from "../utils/Tenrai";
import type { CharacterDragItem } from "../utils/common";
import SeasonPicker from "./SeasonPicker";
import { useFullSeason } from "./useFullSeason";
import { getAnimeCollection, getSeasonPreview } from "../utils/media";
import AppContext from "../contexts/AppContext";
import type { Board } from "./Tierlist/boardReducer";
import {
  getSaveStatus,
  loadBoard,
  storageErrorMessage,
} from "./Tierlist/storage";
import "./AnimeCollections.css";

const charts = [
  { id: "rated", label: "Highest rated" },
  { id: "popular", label: "Most popular" },
] as const;

const seasonal = { id: "season", label: "By season" } as const;
const collections = [...charts, seasonal];
const sizes = [25, 50, 100] as const;
type Size = number | "All";

function currentSeason(): AnimeSeason {
  const now = new Date();
  return {
    year: now.getFullYear(),
    season: seasons[Math.floor(now.getMonth() / 3)],
    continuing: true,
  };
}

function seasonBoard({ season, year, continuing }: AnimeSeason, size: Size) {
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

export interface AnimeSelection {
  mediaId: string;
  title: string;
  initial: CharacterDragItem[] | Board;
}

function chartQuery(chart: AnimeChart, size: number) {
  return {
    queryKey: ["anime-chart", chart, size],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getAnimeCollection(chart, size, signal),
  };
}

function seasonPreviewQuery(
  target: AnimeSeason,
  priority: "high" | "low" = "high"
) {
  const pastYear = target.year < new Date().getFullYear();
  return {
    queryKey: ["anime-season", target],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getSeasonPreview(target, signal, priority),
    // Past seasons are historical catalogs that rarely change.
    staleTime: pastYear ? Infinity : 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  };
}

export default function AnimeCollections({
  onStart,
}: {
  onStart: (selection: AnimeSelection, button: HTMLButtonElement) => void;
}) {
  const queryClient = useQueryClient();
  const [chart, setChart] = useState<(typeof collections)[number]>();
  const [preview, setPreview] = useState<(typeof charts)[number]>();
  const actions = useRef<HTMLDivElement>(null);
  const seasonButton = useRef<HTMLButtonElement>(null);
  const seasonHeading = useRef<HTMLHeadingElement>(null);
  const [chartSize, setChartSize] = useState(25);
  const [seasonSize, setSeasonSize] = useState<Size>(25);
  const [period, setPeriod] = useState(currentSeason);
  const lastSeasonCovers = useRef<CharacterDragItem[] | undefined>(undefined);
  const bySeason = chart?.id === "season";
  const previews = useQueries({
    queries: charts.map(({ id }) => chartQuery(id, 25)),
  });
  const chartResults = useQuery({
    ...chartQuery(!chart || bySeason ? "rated" : chart.id, chartSize),
    enabled: !!chart && !bySeason,
  });
  const previewResults = useQuery({
    ...chartQuery(preview?.id ?? "rated", chartSize),
    enabled: !!preview,
  });
  const lineup = useQueries({
    queries: seasons.map((season) => {
      const target = { ...period, season };
      return {
        ...seasonPreviewQuery(target),
        enabled: bySeason || season === period.season,
      };
    }),
  });
  const seasonResults = lineup[seasons.indexOf(period.season)];
  const first = seasonResults.data;
  useEffect(() => {
    if (first?.highlights?.length) {
      lastSeasonCovers.current = first.highlights;
    }
  }, [first?.highlights]);
  const lineupSettled = lineup.every((entry) => !entry.isFetching);

  // Prefetch adjacent years after the active year settles, prioritizing the
  // previous year since users usually browse backward.
  useEffect(() => {
    if (!bySeason || !lineupSettled) return;
    const lastYear = new Date().getFullYear() + 1;
    const adjacentYears = [period.year - 1, period.year + 1].filter(
      (year) => year >= 1917 && year <= lastYear
    );
    if (!adjacentYears.length) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      for (const year of adjacentYears) {
        for (const season of seasons) {
          const target = { year, season, continuing: period.continuing };
          void queryClient
            .fetchQuery(seasonPreviewQuery(target, "low"))
            .then((preview) => {
              if (cancelled) return;
              const cover = preview.highlights[0]?.imageUrl;
              if (cover) {
                const img = new Image();
                img.src = cover;
              }
            })
            .catch(() => {
              // Ignore aborted or failed background prefetches.
            });
        }
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [bySeason, lineupSettled, period.year, period.continuing, queryClient]);
  const count = first?.total;
  const needsMore = bySeason && seasonSize === "All" && first?.more;
  const fullSeason = useFullSeason(period, seasonResults, !!needsMore);
  const selection = !bySeason
    ? chartResults
    : needsMore
    ? fullSeason
    : seasonResults;
  // When the requested size exceeds a shorter season, select the full set.
  const size = !bySeason
    ? chartSize
    : seasonSize !== "All" && count !== undefined && seasonSize > count
    ? "All"
    : seasonSize;
  const available = !bySeason
    ? chartResults.data
    : needsMore
    ? fullSeason.data
    : first?.items;
  const items = size === "All" ? available : available?.slice(0, size);
  const { setMessage } = useContext(AppContext);
  const board = !chart
    ? undefined
    : bySeason
    ? seasonBoard(period, size)
    : {
        mediaId: `anime-chart-${chart.id}-${size}`,
        title: `${chart.label} anime · Top ${size}`,
      };
  const saved = board && getSaveStatus(board.mediaId) === "saved";
  // A shortened catalogue can disable a size that still has a local snapshot.
  const unavailableSaves =
    bySeason && count !== undefined
      ? sizes.filter(
          (limit) =>
            limit > count &&
            getSaveStatus(seasonBoard(period, limit).mediaId) === "saved"
        )
      : [];

  const resume = (button: HTMLButtonElement, target = board) => {
    try {
      if (!target) return;
      const snapshot = loadBoard(target.mediaId);
      if (snapshot) onStart({ ...target, initial: snapshot }, button);
      else
        setMessage?.({
          text: "This save is no longer available.",
          severity: "warning",
        });
    } catch (error) {
      setMessage?.({ text: storageErrorMessage(error), severity: "error" });
    }
  };

  const chooseCollection = (option: (typeof collections)[number]) => {
    setChart(option);
    setPreview(undefined);
    requestAnimationFrame(() => {
      if (option.id === "season") {
        seasonHeading.current?.focus({ preventScroll: true });
        seasonHeading.current?.scrollIntoView({ block: "nearest" });
      } else {
        actions.current?.scrollIntoView({ block: "nearest" });
      }
    });
  };

  return (
    <section className="collections" aria-labelledby="collection-heading">
      {!bySeason && (
        <div className="collectionChoices">
          <h2 id="collection-heading">Pick an anime collection</h2>
          <div className="charts">
            {collections.map((option, index) => {
              const result =
                option.id === "season" ? seasonResults : previews[index];
              return (
                <CollectionTile
                  key={option.id}
                  label={option.label}
                  buttonRef={option.id === "season" ? seasonButton : undefined}
                  covers={
                    option.id === "season"
                      ? first?.highlights ?? lastSeasonCovers.current
                      : previews[index].data
                  }
                  selected={
                    option.id === "season" ? undefined : chart === option
                  }
                  loading={result.isFetching && !result.data}
                  error={result.isError}
                  onSelect={() => {
                    chooseCollection(option);
                    if (result.isError) void result.refetch();
                  }}
                  onPreview={
                    option.id === "season"
                      ? undefined
                      : () => setPreview(option)
                  }
                />
              );
            })}
          </div>
        </div>
      )}
      {preview && (
        <CollectionPreview
          title={`${preview.label} anime · Top ${chartSize}`}
          items={previewResults.data ?? []}
          loading={previewResults.isFetching}
          onRetry={
            previewResults.isError
              ? () => void previewResults.refetch()
              : undefined
          }
          onClose={() => setPreview(undefined)}
          action={`${chart === preview ? "Continue with" : "Choose"} ${
            preview.label
          }`}
          onChoose={() => chooseCollection(preview)}
        />
      )}
      {chart && board && (
        <div className="collectionOptions">
          {bySeason && (
            <>
              <h2 ref={seasonHeading} tabIndex={-1} id="collection-heading">
                Pick a season
              </h2>
              <SeasonPicker
                value={period}
                onChange={(next) => {
                  setPeriod(next);
                  if (
                    next.year === period.year &&
                    next.continuing === period.continuing
                  ) {
                    requestAnimationFrame(() =>
                      actions.current?.scrollIntoView({ block: "nearest" })
                    );
                  }
                }}
                lineup={lineup}
                onBack={() => {
                  setChart(undefined);

                  requestAnimationFrame(() => seasonButton.current?.focus());
                }}
              />
            </>
          )}
          {selection.isFetching && !items && (!bySeason || needsMore) && (
            <LinearProgress aria-label="Loading anime" />
          )}
          {!selection.isFetching && !items?.length && (
            <Alert
              severity={selection.isError ? "error" : "info"}
              action={
                <Button onClick={() => selection.refetch()}>Retry</Button>
              }
            >
              {selection.isError
                ? "Could not load this anime collection."
                : "No titles available in this collection."}
            </Alert>
          )}
          <div className="rankingFooter" ref={actions}>
            <label className="collectionSize">
              <span>
                {bySeason ? period.season + " " + period.year : chart.label}
              </span>
              <select
                aria-label="Number of titles"
                value={size}
                onChange={(event) => {
                  const next = event.target.value;
                  if (bySeason)
                    setSeasonSize(next === "All" ? "All" : Number(next));
                  else setChartSize(Number(next));
                }}
              >
                {sizes.map((limit) => (
                  <option
                    key={limit}
                    value={limit}
                    disabled={bySeason && count !== undefined && limit > count}
                  >
                    Top {limit}
                  </option>
                ))}
                {bySeason && <option value="All">All titles</option>}
              </select>
            </label>
            <div className="collectionActions">
              {saved && (
                <Button
                  variant="contained"
                  onClick={(event) => resume(event.currentTarget)}
                >
                  Resume
                </Button>
              )}
              <Button
                variant={saved ? "outlined" : "contained"}
                endIcon={!saved && <ArrowForward />}
                disabled={!items?.length}
                onClick={(event) => {
                  if (items?.length)
                    onStart({ ...board, initial: items }, event.currentTarget);
                }}
              >
                {saved ? "Start fresh" : "Start ranking"}
              </Button>
            </div>
          </div>
          {unavailableSaves.map((limit) => (
            <Button
              key={limit}
              onClick={(event) =>
                resume(event.currentTarget, seasonBoard(period, limit))
              }
            >
              Resume saved Top {limit}
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
