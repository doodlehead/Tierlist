import { lazy, Suspense, useRef, useState } from "react";
import { core } from "zod/mini";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import SearchBar from "../components/SearchBar";
import SearchResults from "../components/SearchResults";
import { SearchType, type ResultItem } from "../utils/common";
import { suggestions } from "../utils/SuggestedSearches";
import { getCharacters, searchMedia } from "../utils/media";

const Tierlist = lazy(() => import("../components/Tierlist/Tierlist"));

const mediaTypePrefix = {
  [SearchType.Game]: "game-",
  [SearchType.TVshow]: "tv-",
  [SearchType.Anime]: "anime-",
  [SearchType.Manga]: "manga",
};

const categories = {
  [SearchType.Game]: "games",
  [SearchType.TVshow]: "TV shows",
  [SearchType.Anime]: "anime",
  [SearchType.Manga]: "manga",
};

function providerError(error: unknown, fallback: string) {
  return error instanceof core.$ZodError
    ? "The provider returned unexpected data. Please try again later."
    : fallback;
}

export default function ListMaker() {
  const [type, setType] = useState(SearchType.TVshow);
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<ResultItem>();
  const [expanded, setExpanded] = useState(false);
  const origin = useRef<HTMLButtonElement | null>(null);
  const [dirty, setDirty] = useState(false);
  const search = useQuery({
    queryKey: ["search", type, term],
    queryFn: ({ signal }) => searchMedia(type, term, signal),
    enabled: !!term && !selected,
  });
  const cast = useQuery({
    queryKey: ["characters", type, selected?.id],
    queryFn: selected
      ? ({ signal }) => getCharacters(type, selected.id, signal)
      : skipToken,
  });
  const titles = term ? search.data ?? [] : suggestions[type];
  const editing = selected && !!cast.data?.length;
  const goBack = () => {
    if (
      dirty &&
      !window.confirm("Leave this ranking and discard unsaved changes?")
    )
      return;
    setDirty(false);
    requestAnimationFrame(() => origin.current?.focus());
    setSelected(undefined);
  };
  return (
    <main className="pageRoot">
      <div hidden={!!editing}>
        <h1>Pick a cast to rank</h1>
        <p className="intro">
          Choose a title, then drag your favorite characters into tiers.
        </p>
        <SearchBar
          key={type}
          searchType={type}
          onChangeSearchType={(next) => {
            if (next === type) return;
            setType(next);
            setTerm("");
            setExpanded(false);
            setSelected(undefined);
          }}
          onSearch={(value) => {
            setSelected(undefined);
            setTerm(value);
            if (term === value) void search.refetch();
          }}
        />
        {search.isFetching || cast.isFetching ? (
          <LinearProgress aria-label="Loading titles or cast" />
        ) : null}
        {search.isError && !search.data && (
          <Alert
            severity="error"
            action={<Button onClick={() => search.refetch()}>Retry</Button>}
          >
            {providerError(search.error, "Search failed. Please try again.")}
          </Alert>
        )}
        {cast.isError && !cast.data && (
          <Alert
            severity="error"
            action={<Button onClick={() => cast.refetch()}>Retry</Button>}
          >
            {providerError(
              cast.error,
              "Could not load characters. Select a title to try again."
            )}
          </Alert>
        )}
        {cast.data?.length === 0 && (
          <Alert severity="info">
            {selected?.label} has no characters available.
          </Alert>
        )}
        <div className="galleryTitle">
          <h2>
            {term ? `Results for “${term}”` : `Suggested ${categories[type]}`}
          </h2>
          {term && (
            <Button
              onClick={() => {
                setTerm("");
                setSelected(undefined);
              }}
            >
              Suggestions
            </Button>
          )}
        </div>
        {term && search.data?.length === 0 && (
          <p role="status">No matches. Try another spelling or media type.</p>
        )}
        <SearchResults
          data={term || expanded ? titles : titles.slice(0, 6)}
          illustrated={!term && type === SearchType.TVshow}
          onSelect={(item, button) => {
            origin.current = button;
            if (item.id === selected?.id) void cast.refetch();
            else setSelected(item);
            window.scrollTo(0, 0);
          }}
        />
        {!term && titles.length > 6 && (
          <Button className="more" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Show fewer" : "More suggestions"}
          </Button>
        )}
        {type === SearchType.Game && (
          <p className="gameCredit">
            Game data and images from <a href="https://www.igdb.com/">IGDB</a>
          </p>
        )}
      </div>
      {editing && cast.data && (
        <Suspense fallback={<LinearProgress />}>
          <Button startIcon={<ArrowBack />} onClick={goBack}>
            {term ? "Back to results" : "Back to search"}
          </Button>
          <Tierlist
            key={selected.id}
            mediaId={mediaTypePrefix[type] + selected.id}
            title={selected.label}
            characterData={cast.data}
            onDirty={setDirty}
          />
        </Suspense>
      )}
    </main>
  );
}
