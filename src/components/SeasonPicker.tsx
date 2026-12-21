import { useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  LinearProgress,
  Skeleton,
  TextField,
} from "@mui/material";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import CheckCircle from "@mui/icons-material/CheckCircle";
import { seasons, type AnimeSeason } from "../utils/Tenrai";
import { useFullSeason, type SeasonResult } from "./useFullSeason";

const firstYear = 1917;
const capitalize = (name: string) => name[0].toUpperCase() + name.slice(1);

function SeasonBrowser({
  period,
  result,
  onClose,
  onSelect,
}: {
  period: AnimeSeason;
  result: SeasonResult;
  onClose: () => void;
  onSelect: () => void;
}) {
  const [search, setSearch] = useState("");
  const rest = useFullSeason(period, result, true);
  const items = rest.data ?? result.data?.items ?? [];
  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const label = capitalize(period.season) + " " + period.year;
  return (
    <Dialog
      open
      slotProps={{
        paper: {
          sx: {
            height: "min(780px, 90dvh)",
            width: "calc(100% - 24px)",
            m: 1.5,
            maxHeight: "calc(100% - 24px)",
          },
        },
      }}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="lineupTitle"
    >
      <DialogTitle id="lineupTitle">{label} anime</DialogTitle>
      <DialogContent dividers>
        <TextField
          autoFocus
          fullWidth
          size="small"
          type="search"
          label="Find a title in this season"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {rest.isFetching && (
          <LinearProgress aria-label="Loading remaining anime" />
        )}
        {rest.isError && (
          <Alert
            severity="warning"
            action={<Button onClick={() => rest.refetch()}>Retry</Button>}
          >
            Some titles could not be loaded.
          </Alert>
        )}
        <p role="status">
          {matches.length
            ? matches.length + (matches.length === 1 ? " title" : " titles")
            : rest.isFetching
            ? "Searching the remaining titles…"
            : rest.isError
            ? "No matches among loaded titles"
            : "No matching titles"}
        </p>
        <div className="posterGrid lineupPosters">
          {matches.map((item) => (
            <figure key={item.id}>
              <img loading="lazy" src={item.imageUrl} alt="" />
              <figcaption>{item.name}</figcaption>
            </figure>
          ))}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" onClick={onSelect}>
          Choose {label}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function SeasonPicker({
  value,
  onChange,
  lineup,
}: {
  value: AnimeSeason;
  onChange: (season: AnimeSeason) => void;
  lineup: SeasonResult[];
}) {
  const { year, season, continuing } = value;
  const [browse, setBrowse] = useState<AnimeSeason["season"]>();
  const lastYear = new Date().getFullYear() + 1;
  return (
    <div className="seasonPicker">
      <div className="seasonNavigation">
        <IconButton
          aria-label="Previous year"
          disabled={year === firstYear}
          onClick={() => onChange({ ...value, year: year - 1 })}
        >
          <ChevronLeft />
        </IconButton>
        <select
          aria-label="Year"
          value={year}
          onChange={(event) =>
            onChange({ ...value, year: Number(event.target.value) })
          }
        >
          {Array.from({ length: lastYear - firstYear + 1 }, (_, i) => (
            <option key={i}>{lastYear - i}</option>
          ))}
        </select>
        <IconButton
          aria-label="Next year"
          disabled={year === lastYear}
          onClick={() => onChange({ ...value, year: year + 1 })}
        >
          <ChevronRight />
        </IconButton>
        <FormControlLabel
          control={
            <Checkbox
              checked={continuing}
              onChange={(_, checked) =>
                onChange({ ...value, continuing: checked })
              }
            />
          }
          label="Include continuing shows"
        />
      </div>
      <div className="seasonGrid" role="group" aria-label="Choose a season">
        {seasons.map((name, index) => {
          const result = lineup[index];
          const highlights = result.data?.highlights;
          const isLoading = result.isFetching && !highlights;
          const selected = name === season;
          const label = capitalize(name);
          return (
            <div
              className="seasonEntry"
              key={name}
              aria-busy={result.isFetching || undefined}
            >
              <button
                className="seasonChoice"
                aria-pressed={selected}
                aria-label={label}
                aria-description={
                  isLoading
                    ? "Loading"
                    : highlights?.map((item) => item.name).join(", ")
                }
                onClick={() => onChange({ ...value, season: name })}
              >
                <span className="seasonArt">
                  {isLoading ? (
                    <Skeleton
                      variant="rectangular"
                      animation="wave"
                      sx={{ width: "100%", height: "100%" }}
                    />
                  ) : (
                    highlights?.map((item) => (
                      <img
                        key={item.id}
                        src={item.imageUrl}
                        alt=""
                        decoding="async"
                      />
                    ))
                  )}
                </span>
                <span className="seasonInfo">
                  <strong>
                    {label} {selected && <CheckCircle fontSize="small" />}
                  </strong>
                  {highlights?.length ? (
                    highlights.map((item) => (
                      <span key={item.id} title={item.name}>
                        {item.name}
                      </span>
                    ))
                  ) : isLoading ? (
                    <span className="seasonSkeletonLines" aria-hidden="true">
                      <Skeleton variant="text" animation="wave" width="88%" />
                      <Skeleton variant="text" animation="wave" width="72%" />
                      <Skeleton variant="text" animation="wave" width="80%" />
                    </span>
                  ) : (
                    <span>
                      {result.isError
                        ? "Preview unavailable"
                        : "No titles available"}
                    </span>
                  )}
                </span>
              </button>
              {isLoading && (
                <span className="browseSeason browseSeasonSkeleton" aria-hidden="true">
                  <Skeleton variant="text" animation="wave" width={108} />
                </span>
              )}
              {!!result.data?.total && (
                <button
                  className="browseSeason"
                  aria-label={`Browse ${label} ${year}, ${result.data.total} titles`}
                  onClick={() => setBrowse(name)}
                >
                  Browse {result.data.total}{" "}
                  {result.data.total === 1 ? "title" : "titles"}{" "}
                  <ChevronRight fontSize="small" />
                </button>
              )}
              {result.isError && !selected && (
                <button
                  className="browseSeason"
                  onClick={() => result.refetch()}
                >
                  Retry
                </button>
              )}
            </div>
          );
        })}
      </div>
      {browse && (
        <SeasonBrowser
          period={{ ...value, season: browse }}
          result={lineup[seasons.indexOf(browse)]}
          onClose={() => setBrowse(undefined)}
          onSelect={() => {
            onChange({ ...value, season: browse });
            setBrowse(undefined);
          }}
        />
      )}
    </div>
  );
}
