import {
  Activity,
  lazy,
  Suspense,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  ViewTransition,
} from "react";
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

const loadBoard = () => import("../components/Tierlist/Tierlist");
const Tierlist = lazy(loadBoard);
// Rendering the board tries again and reports a failure.
const preloadBoard = () => void loadBoard().catch(() => {});

interface OpenBoard {
  from: "collections" | "saved lists" | "results" | "search";
  // The cover or collection that grows into the tray.
  pick?: string;
  ranking: Ranking;
}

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
  const [opened, setOpened] = useState<OpenBoard>();
  const [dirty, setDirty] = useState(false);
  const [saves, refreshSaves] = useSavedLists();
  const [savedOpen, setSavedOpen] = useState(false);

  // Leaving a board returns to the button that opened it and its place on the page.
  const savedButton = useRef<HTMLButtonElement>(null);
  const origin = useRef<{
    button: HTMLButtonElement | null;
    scroll: number;
    reopenSaved?: boolean;
  }>({ button: null, scroll: 0 });

  // Give the first screen a head start, then get the board and the anime
  // collections ready.
  useEffect(() => {
    const timer = setTimeout(() => {
      preloadBoard();
      prefetchCollections(queryClient);
    }, 1000);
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

  const castBoard = useMemo((): OpenBoard | undefined => {
    if (!selected || !cast.data?.length) return undefined;
    const { id, label: title, imageUrl } = selected;
    return {
      from: term ? "results" : "search",
      pick: String(id),
      ranking: {
        mediaId: titleMediaId(type, id),
        title,
        info: { title, imageUrl },
        anime: false,
        initial: cast.data,
      },
    };
  }, [selected, cast.data, type, term]);

  // Deferring the switch lets React animate it. The picker stays on screen until
  // the board is ready. The saved lists panel already slides over the switch.
  const nextBoard = opened ?? castBoard;
  const deferredBoard = useDeferredValue(nextBoard);
  const board =
    (nextBoard ?? deferredBoard)?.from === "saved lists"
      ? nextBoard
      : deferredBoard;
  const boardOpen = !!board;
  const openingCast = cast.isFetching || (!!castBoard && !board);

  // Runs inside the transition, so each side is captured where it will rest.
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    if (wasOpen.current === boardOpen) return;
    wasOpen.current = boardOpen;
    if (boardOpen) {
      window.scrollTo(0, 0);
      return;
    }
    const { button, scroll, reopenSaved } = origin.current;
    window.scrollTo(0, scroll);
    button?.focus();
    // The panel returns focus to its button when it closes.
    if (reopenSaved) setSavedOpen(true);
  }, [boardOpen]);

  // A cover can be far below the messages about its cast.
  const castMessage = useRef<HTMLDivElement>(null);
  const castUnavailable =
    !cast.isFetching && (cast.isError || cast.data?.length === 0);
  useEffect(() => {
    if (castUnavailable)
      castMessage.current?.scrollIntoView({ block: "nearest" });
  }, [castUnavailable]);

  const titles = term ? (search.data ?? []) : suggestions[type];
  const canExpand = !term && titles.length > collapsedSuggestions;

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
  };

  return (
    <main className="pageRoot">
      <Suspense fallback={<LinearProgress />}>
        <Activity mode={board ? "hidden" : "visible"}>
          <ViewTransition enter="picker-in" exit="picker-out" default="none">
            <div className="picker">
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
                  onStart={(next, button, pick) => {
                    origin.current = { button, scroll: window.scrollY };
                    setOpened({ from: "collections", pick, ranking: next });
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
                {search.isFetching && (
                  <LinearProgress aria-label="Loading titles" />
                )}
                <QueryError
                  query={search}
                  message="Search failed. Please try again."
                />
                <div ref={castMessage} className="castMessage">
                  {/* Retry can be far from the cover that shows progress. */}
                  {cast.isFetching && cast.errorUpdateCount > 0 && (
                    <LinearProgress aria-label="Loading characters" />
                  )}
                  <QueryError
                    query={cast}
                    message="Could not load characters. Select a title to try again."
                  />
                  {cast.data?.length === 0 && (
                    <Alert severity="info">
                      {selected?.label} has no characters available.
                    </Alert>
                  )}
                </div>
                <div className="galleryTitle">
                  <h2>
                    {term
                      ? `Results for “${term}”`
                      : `Suggested ${categories[type]}`}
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
                  <p role="status">
                    No matches. Try another spelling or media type.
                  </p>
                )}
                <SearchResults
                  data={
                    canExpand && !expanded
                      ? titles.slice(0, collapsedSuggestions)
                      : titles
                  }
                  illustrated={!term && type === SearchType.TVshow}
                  openingId={openingCast ? selected?.id : undefined}
                  onSelect={(item, button) => {
                    origin.current = { button, scroll: window.scrollY };
                    preloadBoard();
                    if (item.id === selected?.id) void cast.refetch();
                    else setSelected(item);
                  }}
                />
                {canExpand && (
                  <Button
                    className="more"
                    onClick={() => setExpanded(!expanded)}
                  >
                    {expanded ? "Show fewer" : "More suggestions"}
                  </Button>
                )}
                {type === SearchType.Game && (
                  <p className="gameCredit">
                    Game data and images from{" "}
                    <a href="https://www.igdb.com/">IGDB</a>
                  </p>
                )}
              </div>
            </div>
          </ViewTransition>
        </Activity>
        {board && (
          <ViewTransition enter="board-in" exit="board-out" default="none">
            <div className="boardView">
              <Button startIcon={<ArrowBack />} onClick={goBack}>
                {`Back to ${board.from}`}
              </Button>
              <Tierlist
                key={board.ranking.mediaId}
                ranking={board.ranking}
                pick={board.pick}
                onDirty={setDirty}
              />
            </div>
          </ViewTransition>
        )}
      </Suspense>
      <SavedLists
        open={savedOpen}
        saves={saves}
        onChange={refreshSaves}
        onClose={() => setSavedOpen(false)}
        onResume={(next) => {
          origin.current = {
            button: savedButton.current,
            scroll: window.scrollY,
            reopenSaved: true,
          };
          setSavedOpen(false);
          setOpened({ from: "saved lists", ranking: next });
        }}
      />
    </main>
  );
}
