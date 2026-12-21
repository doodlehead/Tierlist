import { useContext, useEffect, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowForward from "@mui/icons-material/ArrowForward";
import CheckCircle from "@mui/icons-material/CheckCircle";
import RadioButtonUnchecked from "@mui/icons-material/RadioButtonUnchecked";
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
  const [chart, setChart] = useState<(typeof collections)[number]>(charts[0]);
  const [chartSize, setChartSize] = useState(25);
  const [seasonSize, setSeasonSize] = useState<Size>(25);
  const [period, setPeriod] = useState(currentSeason);
  const lastSeasonCovers = useRef<CharacterDragItem[] | undefined>(undefined);
  const bySeason = chart.id === "season";
  const previews = useQueries({
    queries: charts.map(({ id }) => chartQuery(id, 25)),
  });
  const chartResults = useQuery({
    ...chartQuery(bySeason ? "rated" : chart.id, chartSize),
    enabled: !bySeason,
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
  const board = bySeason
    ? seasonBoard(period, size)
    : {
        mediaId: `anime-chart-${chart.id}-${size}`,
        title: `${chart.label} anime · Top ${size}`,
      };
  const saved = getSaveStatus(board.mediaId) === "saved";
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

  return (
    <section
      className={bySeason ? "collections seasonal" : "collections"}
      aria-labelledby="collection-heading"
    >
      <div className="collectionChoices">
        <h2 id="collection-heading">Pick an anime collection</h2>
        <div className="charts">
          {collections.map((option, index) => {
            const selected = chart === option;
            const preview =
              option.id === "season"
                ? {
                    data: first?.highlights ?? lastSeasonCovers.current,
                    isFetching: seasonResults.isFetching,
                    isStaleCover: !first?.highlights && seasonResults.isFetching,
                  }
                : { ...previews[index], isStaleCover: false };
            const covers = preview.data;
            return (
              <button
                key={option.id}
                aria-pressed={selected}
                onClick={() => setChart(option)}
              >
                <span className="chartLabel">
                  {selected ? <CheckCircle /> : <RadioButtonUnchecked />}
                  {option.label}
                </span>
                <span
                  className={preview.isStaleCover ? "covers coversStale" : "covers"}
                  aria-hidden="true"
                >
                  {covers?.length
                    ? covers
                        .slice(0, 3)
                        .map((item) => (
                          <img
                            key={item.id}
                            src={item.imageUrl}
                            alt=""
                            title={item.name}
                          />
                        ))
                    : preview.isFetching
                    ? "Loading covers…"
                    : "Preview unavailable"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="collectionOptions">
        {!bySeason && (
          <div className="chartPreview">
            <h2>{chart.label} anime</h2>
            <div className="posterGrid">
              {items?.slice(0, 10).map((item) => (
                <figure key={item.id}>
                  <img loading="lazy" src={item.imageUrl} alt="" />
                  <figcaption title={item.name}>{item.name}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
        {bySeason && (
          <SeasonPicker value={period} onChange={setPeriod} lineup={lineup} />
        )}
        {selection.isFetching && !items && (!bySeason || needsMore) && (
          <LinearProgress aria-label="Loading anime" />
        )}
        {!selection.isFetching && !items?.length && (
          <Alert
            severity={selection.isError ? "error" : "info"}
            action={<Button onClick={() => selection.refetch()}>Retry</Button>}
          >
            {selection.isError
              ? "Could not load this anime collection."
              : "No titles available in this collection."}
          </Alert>
        )}
        <div className="rankingFooter">
          <label className="collectionSize">
            <span>
              {bySeason
                ? period.season + " " + period.year
                : "Number of titles"}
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
    </section>
  );
}
