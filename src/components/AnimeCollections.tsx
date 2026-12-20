import { useContext, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowForward from "@mui/icons-material/ArrowForward";
import CheckCircle from "@mui/icons-material/CheckCircle";
import RadioButtonUnchecked from "@mui/icons-material/RadioButtonUnchecked";
import type { AnimeChart } from "../utils/Tenrai";
import type { CharacterDragItem } from "../utils/common";
import { getAnimeCollection } from "../utils/media";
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

export default function AnimeCollections({
  onStart,
}: {
  onStart: (selection: AnimeSelection, button: HTMLButtonElement) => void;
}) {
  const [chart, setChart] = useState<(typeof charts)[number]>(charts[0]);
  const [size, setSize] = useState(25);
  // The preview doubles as the default board. Only request larger sets on demand.
  const previews = useQueries({
    queries: charts.map(({ id }) => chartQuery(id, 25)),
  });
  const selection = useQuery(chartQuery(chart.id, size));
  const items = selection.data;
  const { setMessage } = useContext(AppContext);
  const mediaId = `anime-chart-${chart.id}-${size}`;
  const title = `${chart.label} anime · Top ${size}`;
  const saved = getSaveStatus(mediaId) === "saved";

  const resume = (button: HTMLButtonElement) => {
    try {
      const snapshot = loadBoard(mediaId);
      if (snapshot) onStart({ mediaId, title, initial: snapshot }, button);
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
    <section className="collections" aria-labelledby="collection-heading">
      <h2 id="collection-heading">Pick an anime collection</h2>
      <div className="charts">
        {charts.map((option, index) => {
          const selected = chart === option;
          const preview = previews[index];
          const covers = selected && items?.length ? items : preview.data;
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
              <span className="covers" aria-hidden="true">
                {covers?.length
                  ? covers
                      .slice(0, 3)
                      .map((item) => (
                        <img key={item.id} src={item.imageUrl} alt="" />
                      ))
                  : preview.isFetching
                  ? "Loading covers…"
                  : "Preview unavailable"}
              </span>
            </button>
          );
        })}
      </div>
      <div
        className="collectionSize"
        role="group"
        aria-label="Number of titles"
      >
        Number of titles
        <div className="switcher">
          {[25, 50, 100].map((count) => (
            <button
              key={count}
              aria-pressed={size === count}
              onClick={() => setSize(count)}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
      {selection.isFetching && !items && (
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
              onStart({ mediaId, title, initial: items }, event.currentTarget);
          }}
        >
          {saved ? "Start fresh" : "Start ranking"}
        </Button>
      </div>
    </section>
  );
}
