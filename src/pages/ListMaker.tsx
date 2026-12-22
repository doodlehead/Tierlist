import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { core } from "zod/mini";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import BookmarkBorder from "@mui/icons-material/BookmarkBorder";
import AnimeCollections, {
  type AnimeSelection,
} from "../components/AnimeCollections";
import SearchBar from "../components/SearchBar";
import SearchResults from "../components/SearchResults";
import SavedLists, { type ResumedList } from "../components/SavedLists";
import { readSavedLists } from "../components/Tierlist/savedLists";
import { SearchType, type ResultItem } from "../utils/common";
import { prefetchCollections } from "../utils/animeQueries";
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
  const [animeMode, setAnimeMode] = useState(false);
  const queryClient = useQueryClient();
  // Give the first screen a head start, then get the anime collections ready.
  useEffect(() => {
    const timer = setTimeout(() => prefetchCollections(queryClient), 1000);
    return () => clearTimeout(timer);
  }, [queryClient]);
  const [collection, setCollection] = useState<AnimeSelection>();
  const [resumed, setResumed] = useState<ResumedList>();
  const [saves, setSaves] = useState(readSavedLists);
  const [savedOpen, setSavedOpen] = useState(false);
  const savedButton = useRef<HTMLButtonElement>(null);
  const refreshSaves = () => setSaves(readSavedLists());
  // Keep the count right when another tab saves or deletes a list.
  useEffect(() => {
    const update = () => setSaves(readSavedLists());
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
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
  const ranking: (Omit<ResumedList, "initial"> & AnimeSelection) | undefined =
    resumed ??
    (collection
      ? { ...collection, anime: true, info: { title: collection.title } }
      : selected && cast.data?.length
      ? {
          mediaId: mediaTypePrefix[type] + selected.id,
          title: selected.label,
          initial: cast.data,
          anime: false,
          info: { title: selected.label, imageUrl: selected.imageUrl },
        }
      : undefined);
  const goBack = () => {
    if (
      dirty &&
      !window.confirm("Leave this ranking and discard unsaved changes?")
    )
      return;
    setDirty(false);
    setCollection(undefined);
    setResumed(undefined);
    refreshSaves();
    requestAnimationFrame(() => {
      // The panel returns focus to its button when it closes.
      if (resumed) {
        savedButton.current?.focus();
        setSavedOpen(true);
      } else origin.current?.focus();
    });
    setSelected(undefined);
  };
  return (
    <main className="pageRoot">
      <div hidden={!!ranking} className="picker">
        <header className="pickerHeader">
          <h1>What are you ranking?</h1>
          <div className="pickerModes">
            <div className="switcher" role="group" aria-label="Ranking mode">
              <button
                aria-pressed={!animeMode}
                onClick={() => setAnimeMode(false)}
              >
                Characters
              </button>
              <button
                aria-pressed={animeMode}
                onPointerEnter={() => prefetchCollections(queryClient)}
                onFocus={() => prefetchCollections(queryClient)}
                onClick={() => {
                  setSelected(undefined);
                  setAnimeMode(true);
                }}
              >
                Anime titles
              </button>
            </div>
            <button
              ref={savedButton}
              className="savedButton"
              aria-label={`Saved lists (${saves.length})`}
              aria-haspopup="dialog"
              onClick={() => {
                refreshSaves();
                setSavedOpen(true);
              }}
            >
              <BookmarkBorder />
              Saved
              {saves.length > 0 && <span>{saves.length}</span>}
            </button>
          </div>
        </header>
        {animeMode && (
          <AnimeCollections
            onStart={(selection, button) => {
              origin.current = button;
              setCollection(selection);
              window.scrollTo(0, 0);
            }}
          />
        )}
        <div hidden={animeMode}>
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
      </div>
      <SavedLists
        open={savedOpen}
        saves={saves}
        onChange={refreshSaves}
        onClose={() => setSavedOpen(false)}
        onResume={(list) => {
          setSavedOpen(false);
          setResumed(list);
          window.scrollTo(0, 0);
        }}
      />
      {ranking && (
        <Suspense fallback={<LinearProgress />}>
          <Button startIcon={<ArrowBack />} onClick={goBack}>
            {resumed
              ? "Back to saved lists"
              : collection
              ? "Back to collections"
              : term
              ? "Back to results"
              : "Back to search"}
          </Button>
          <Tierlist
            key={ranking.mediaId}
            mediaId={ranking.mediaId}
            title={ranking.title}
            info={ranking.info}
            initial={ranking.initial}
            anime={ranking.anime}
            onDirty={setDirty}
          />
        </Suspense>
      )}
    </main>
  );
}
