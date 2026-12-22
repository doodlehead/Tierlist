import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import AnimeCollections from "../components/AnimeCollections/AnimeCollections";
import PickerHeader from "../components/PickerHeader";
import QueryError from "../components/QueryError";
import SavedLists from "../components/SavedLists/SavedLists";
import SearchBar from "../components/SearchBar";
import SearchResults from "../components/SearchResults";
import { useSavedLists } from "../components/SavedLists/useSavedLists";
import type { Ranking } from "../saves/storage";
import { SearchType, type ResultItem } from "../utils/common";
import { prefetchCollections } from "../utils/animeQueries";
import { suggestions } from "../utils/suggestedSearches";
import { getCharacters, searchMedia } from "../utils/media";
import { titleMediaId } from "../utils/mediaIds";

const Tierlist = lazy(() => import("../components/Tierlist/Tierlist"));

const categories = {
  [SearchType.Game]: "games",
  [SearchType.TVshow]: "TV shows",
  [SearchType.Anime]: "anime",
  [SearchType.Manga]: "manga",
};
const collapsedSuggestions = 6;

export default function ListMaker() {
  const queryClient = useQueryClient();
  const [animeMode, setAnimeMode] = useState(false);

  // Character search
  const [type, setType] = useState(SearchType.TVshow);
  const [term, setTerm] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<ResultItem>();

  // Collections and saves open right away. A selected title opens with its cast.
  const [opened, setOpened] = useState<{
    from: "collections" | "saved lists";
    ranking: Ranking;
  }>();
  const [dirty, setDirty] = useState(false);
  const [saves, refreshSaves] = useSavedLists();
  const [savedOpen, setSavedOpen] = useState(false);

  // Leaving a board returns focus to the button that opened it.
  const savedButton = useRef<HTMLButtonElement>(null);
  const origin = useRef<HTMLButtonElement | null>(null);

  // Give the first screen a head start, then get the anime collections ready.
  useEffect(() => {
    const timer = setTimeout(() => prefetchCollections(queryClient), 1000);
    return () => clearTimeout(timer);
  }, [queryClient]);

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

  let ranking = opened?.ranking;
  if (!ranking && selected && cast.data?.length) {
    const { id, label: title, imageUrl } = selected;
    ranking = {
      mediaId: titleMediaId(type, id),
      title,
      info: { title, imageUrl },
      anime: false,
      initial: cast.data,
    };
  }

  const titles = term ? (search.data ?? []) : suggestions[type];
  const canExpand = !term && titles.length > collapsedSuggestions;
  const backTo = opened?.from ?? (term ? "results" : "search");

  const goBack = () => {
    if (
      dirty &&
      !window.confirm("Leave this ranking and discard unsaved changes?")
    )
      return;
    setDirty(false);
    setOpened(undefined);
    setSelected(undefined);
    refreshSaves();
    requestAnimationFrame(() => {
      // The panel returns focus to its button when it closes.
      if (opened?.from === "saved lists") {
        savedButton.current?.focus();
        setSavedOpen(true);
      } else origin.current?.focus();
    });
  };

  return (
    <main className="pageRoot">
      <div hidden={!!ranking} className="picker">
        <PickerHeader
          animeMode={animeMode}
          savedCount={saves.length}
          savedButtonRef={savedButton}
          onChangeMode={(next) => {
            if (next) setSelected(undefined);
            setAnimeMode(next);
          }}
          onAnimeIntent={() => prefetchCollections(queryClient)}
          onOpenSaved={() => {
            refreshSaves();
            setSavedOpen(true);
          }}
        />
        {animeMode && (
          <AnimeCollections
            onStart={(next, button) => {
              origin.current = button;
              setOpened({ from: "collections", ranking: next });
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
          {(search.isFetching || cast.isFetching) && (
            <LinearProgress aria-label="Loading titles or cast" />
          )}
          <QueryError
            query={search}
            message="Search failed. Please try again."
          />
          <QueryError
            query={cast}
            message="Could not load characters. Select a title to try again."
          />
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
            data={
              canExpand && !expanded
                ? titles.slice(0, collapsedSuggestions)
                : titles
            }
            illustrated={!term && type === SearchType.TVshow}
            onSelect={(item, button) => {
              origin.current = button;
              if (item.id === selected?.id) void cast.refetch();
              else setSelected(item);
              window.scrollTo(0, 0);
            }}
          />
          {canExpand && (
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
        onResume={(next) => {
          setSavedOpen(false);
          setOpened({ from: "saved lists", ranking: next });
          window.scrollTo(0, 0);
        }}
      />
      {ranking && (
        <Suspense fallback={<LinearProgress />}>
          <Button startIcon={<ArrowBack />} onClick={goBack}>
            {`Back to ${backTo}`}
          </Button>
          <Tierlist
            key={ranking.mediaId}
            ranking={ranking}
            onDirty={setDirty}
          />
        </Suspense>
      )}
    </main>
  );
}
