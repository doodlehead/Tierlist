import {
  Activity,
  lazy,
  Suspense,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  ViewTransition,
} from "react";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import { describeBoard, track } from "../analytics/analytics";
import AnimeCollections from "../components/AnimeCollections/AnimeCollections";
import BoardCrash from "../components/BoardCrash";
import ErrorBoundary from "../components/ErrorBoundary";
import GameLook from "../gameStyles/GameLook";
import { gachaGameId, useGameStyle } from "../gameStyles/useGameStyle";
import CategoryPicker from "../components/CustomLists/CategoryPicker";
import PickerHeader, { type PickerMode } from "../components/PickerHeader";
import QueryError from "../components/QueryError";
import SavedLists from "../components/SavedLists/SavedLists";
import SavedListsButton, {
  type NewList,
} from "../components/SavedLists/SavedListsButton";
import SearchBar from "../components/SearchBar";
import SearchResults from "../components/SearchResults";
import SourceCredit from "../components/SourceCredit";
import { useSavedLists } from "../components/SavedLists/useSavedLists";
import type { BoardControls } from "../components/Tierlist/BoardToolbar";
import { clearDraft } from "../saves/drafts";
import { loadBoard as loadSave, type Ranking } from "../saves/storage";
import {
  categories,
  MISSING_IMAGE_PLACEHOLDER,
  SearchType,
  type ResultItem,
} from "../utils/common";
import { prefetchCollections } from "../utils/animeQueries";
import { suggestions } from "../utils/suggestedSearches";
import { castQuery, titleInfoQuery } from "../utils/castQuery";
import { searchMedia } from "../utils/media";
import { searchProblem } from "../utils/searchTerm";
import { parseTitleMediaId, titleMediaId } from "../utils/mediaIds";
import { parseTitlePath } from "../utils/paths";
import {
  clearEntry,
  markSaved,
  pushEntry,
  readEntry,
  reopenBoard,
  type OpenBoard,
} from "./boardHistory";

const loadBoard = () => import("../components/Tierlist/Tierlist");
const Tierlist = lazy(loadBoard);
const loadStage = () => import("../gameStyles/GameStage");
const GameStage = lazy(loadStage);
// Rendering the board tries again and reports a failure.
const preloadBoard = () => void loadBoard().catch(() => {});

const collapsedSuggestions = 6;

// The part of the picker that a board came from.
const modes: Partial<Record<OpenBoard["from"], PickerMode>> = {
  collections: "anime",
  categories: "anything",
};

// Going forward to a resumed save must not bring back an older version of it.
function reread(board: OpenBoard): OpenBoard {
  const { ranking } = board;
  if (Array.isArray(ranking.initial)) return board;
  try {
    const initial = loadSave(ranking.mediaId) ?? ranking.initial;
    return { ...board, ranking: { ...ranking, initial } };
  } catch {
    return board;
  }
}

interface Props {
  // A board to open right away, from someone's shared ranking.
  start?: OpenBoard;
  headerActions: HTMLElement | null;
}

export default function ListMaker({ start, headerActions }: Props) {
  const queryClient = useQueryClient();
  // A reload brings unsaved work and saves straight back.
  const [opened, setOpened] = useState(() => start ?? reopenBoard());
  // Otherwise a title's address loads its cast, without showing the picker.
  const [link, setLink] = useState(() =>
    opened ? undefined : parseTitlePath(location.pathname),
  );
  const [mode, setMode] = useState<PickerMode>(
    (opened && modes[opened.from]) ?? "characters",
  );

  // Character search
  const [type, setType] = useState(
    () =>
      link?.type ??
      // Leaving a reopened gacha board returns to the other games.
      (opened?.from === "search" &&
      parseTitleMediaId(opened.ranking.mediaId)?.type === SearchType.Gacha
        ? SearchType.Gacha
        : SearchType.TVshow),
  );
  const [term, setTerm] = useState("");
  // The gacha games are few enough to pick from. A search made for another type
  // waits until someone goes back to it.
  const isMenu = type === SearchType.Gacha;
  const searched = isMenu ? "" : term;
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<ResultItem>();

  const [dirty, setDirty] = useState(false);
  // A crashed board can't ask about unsaved changes, so leaving keeps its draft.
  const [crashed, setCrashed] = useState(false);
  const [saves, refreshSaves] = useSavedLists();
  const [savedOpen, setSavedOpen] = useState(false);
  const [newList, setNewList] = useState<NewList>();
  // Forget it once it has landed, so nothing can play it again.
  useEffect(() => {
    if (!newList) return;
    const timer = setTimeout(() => setNewList(undefined), 1000);
    return () => clearTimeout(timer);
  }, [newList]);

  // Leaving a board returns to the button that opened it and its place on the page.
  const savedButton = useRef<HTMLButtonElement>(null);
  const origin = useRef<{
    button: HTMLButtonElement | null;
    scroll: number;
    reopenSaved?: boolean;
  }>({ button: null, scroll: 0, reopenSaved: opened?.from === "saved lists" });

  // Give the first screen a head start, then get the board and the anime
  // collections ready.
  useEffect(() => {
    if (link) preloadBoard();
    const timer = setTimeout(() => {
      preloadBoard();
      prefetchCollections(queryClient);
    }, 1000);
    return () => clearTimeout(timer);
  }, [queryClient, link]);

  // Only gacha boards have a theme switch.
  useEffect(() => {
    if (isMenu) void loadStage().catch(() => {});
  }, [isMenu]);

  const search = useQuery({
    queryKey: ["search", type, term],
    queryFn:
      type === SearchType.Gacha
        ? skipToken
        : ({ signal }) => searchMedia(type, term, signal),
    enabled: !!term && !selected,
  });
  const linked = useQuery({
    ...titleInfoQuery(link),
    select: ({ title, imageUrl = MISSING_IMAGE_PLACEHOLDER }): ResultItem => ({
      id: link?.id ?? 0,
      label: title,
      imageUrl,
    }),
  });
  const chosen = selected ?? (link && linked.data);
  const castId = selected?.id ?? link?.id;
  const cast = useQuery({
    ...castQuery(type, castId ?? 0),
    enabled: !!castId,
  });
  // Loads beside the cast, since the board waits for both.
  useGameStyle(castId ? titleMediaId(type, castId) : undefined);

  const castBoard = useMemo((): OpenBoard | undefined => {
    if (!chosen || !cast.data?.length) return undefined;
    const { id, label: title, imageUrl } = chosen;
    return {
      from: searched ? "results" : "search",
      pick: String(id),
      ranking: {
        mediaId: titleMediaId(type, id),
        title,
        info: { title, imageUrl },
        anime: false,
        initial: cast.data,
      },
    };
  }, [chosen, cast.data, type, searched]);

  // Collections and saves open right away. A selected title opens with its cast.
  // Deferring the switch lets React animate it. The picker stays on screen until
  // the board is ready. The saved lists panel already slides over the switch.
  const nextBoard = opened ?? castBoard;
  const deferredBoard = useDeferredValue(nextBoard);
  const board =
    (nextBoard ?? deferredBoard)?.from === "saved lists"
      ? nextBoard
      : deferredBoard;
  const boardOpen = !!board;
  const backTo = (from: OpenBoard["from"] = "search") => (
    <span>
      Back
      {/* Phones hide this beside a theme switch. */}
      <span className="backPlace">
        {" to "}
        {isMenu && (from === "search" || from === "results")
          ? categories[type]
          : from}
      </span>
    </span>
  );
  const openingCast = cast.isFetching || (!!castBoard && !board);

  // Runs inside the transition, so each side is captured where it will rest.
  const wasOpen = useRef(false);
  const lastBoard = useRef<OpenBoard>(undefined);
  useLayoutEffect(() => {
    if (wasOpen.current === boardOpen) {
      // The saved lists panel can swap one board for another.
      const last = lastBoard.current?.ranking.mediaId;
      if (!board || board.ranking.mediaId === last) return;
    }
    wasOpen.current = boardOpen;
    if (board) {
      const { mediaId, title } = board.ranking;
      // A reload, or going forward again, already has an entry for it.
      if (readEntry()?.ranking.mediaId !== mediaId)
        track("board_opened", {
          ...describeBoard(mediaId, title),
          from: board.from,
        });
      pushEntry(board);
      lastBoard.current = board;
      // The board needs to know whether its title already has a save.
      refreshSaves();
      window.scrollTo(0, 0);
      return;
    }
    const { button, scroll, reopenSaved } = origin.current;
    window.scrollTo(0, scroll);
    if (reopenSaved) {
      // The panel returns focus to its button when it closes.
      savedButton.current?.focus({ preventScroll: true });
      setSavedOpen(true);
    } else button?.focus();
  }, [boardOpen, board, refreshSaves]);

  const boardTitle = board?.ranking.title;
  useEffect(() => {
    document.title = [boardTitle, "Tierlist Maker"].filter(Boolean).join(" · ");
  }, [boardTitle]);

  // A cover can be far below the messages about its cast.
  const castMessage = useRef<HTMLDivElement>(null);
  const castUnavailable =
    !cast.isFetching && (cast.isError || cast.data?.length === 0);
  useEffect(() => {
    if (castUnavailable)
      castMessage.current?.scrollIntoView({ block: "nearest" });
  }, [castUnavailable]);

  const titles = searched ? (search.data ?? []) : suggestions[type];
  const noMatches = !!searched && search.data?.length === 0;
  useEffect(() => {
    if (noMatches) track("search_empty", { kind: type });
  }, [noMatches, type, term]);
  const canExpand =
    !searched && !isMenu && titles.length > collapsedSuggestions;

  const openSaved = () => {
    refreshSaves();
    setSavedOpen(true);
  };

  const close = () => {
    if (nextBoard && !crashed) clearDraft(nextBoard.ranking.mediaId);
    setDirty(false);
    setOpened(undefined);
    setSelected(undefined);
    setLink(undefined);
    refreshSaves();
  };

  // Going back takes a moment. A second click must not leave the site.
  const leaving = useRef(false);
  const [askToLeave, setAskToLeave] = useState(false);
  // The saved list to open once someone agrees to leave the current board.
  const nextList = useRef<Ranking>(undefined);
  const boardControls = useRef<BoardControls>(null);
  const leave = () => {
    setAskToLeave(false);
    if (leaving.current) return;
    const entry = readEntry();
    if (entry && !entry.direct) {
      leaving.current = true;
      history.back();
      return;
    }
    // There is no picker to go back to, so this entry becomes it.
    clearEntry();
    close();
  };
  const goBack = () => {
    nextList.current = undefined;
    if (dirty && !crashed) setAskToLeave(true);
    else leave();
  };

  const openList = (ranking: Ranking) => {
    setSavedOpen(false);
    setAskToLeave(false);
    // An address that never became a board turns into the picker behind this.
    if (!nextBoard && link) {
      clearEntry();
      setLink(undefined);
    }
    if (nextBoard && !crashed) clearDraft(nextBoard.ranking.mediaId);
    origin.current = {
      button: savedButton.current,
      // From a board, keep the place it was opened from.
      scroll: nextBoard ? origin.current.scroll : window.scrollY,
      reopenSaved: true,
    };
    setOpened({ from: "saved lists", ranking });
  };
  const resumeList = (ranking: Ranking) => {
    if (ranking.mediaId === nextBoard?.ranking.mediaId) {
      setSavedOpen(false);
      boardControls.current?.resume();
    } else if (nextBoard && dirty && !crashed) {
      // The panel stays open, so Cancel returns to the list.
      nextList.current = ranking;
      setAskToLeave(true);
    } else openList(ranking);
  };

  // The browser's Back button and the one on the board both end up here.
  const onHistoryMove = useEffectEvent((event: PopStateEvent) => {
    const agreed = leaving.current;
    leaving.current = false;
    const entry = readEntry(event.state);
    if (entry) {
      // Someone stayed on the board, so its entry is current again.
      if (nextBoard) return;
      const last = lastBoard.current;
      const title = parseTitlePath(location.pathname);
      if (last?.ranking.mediaId === entry.ranking.mediaId)
        setOpened(reread(last));
      else if (title) {
        setType(title.type);
        setTerm("");
        setLink(title);
      } else history.back();
      return;
    }
    if (!nextBoard && !link) return;
    if (savedOpen) {
      // Back closes the panel first, as it would on its own page.
      setSavedOpen(false);
      setAskToLeave(false);
      return history.forward();
    }
    if (dirty && !agreed && !crashed) {
      // Stay on the board's entry while the question is open.
      nextList.current = undefined;
      setAskToLeave(true);
      return history.forward();
    }
    close();
  });
  const clearUnused = useEffectEvent(() => {
    // An entry with nothing to reopen starts over at the picker.
    if (!wasOpen.current && !link) clearEntry();
  });
  useEffect(() => {
    clearUnused();
    window.addEventListener("popstate", onHistoryMove);
    return () => window.removeEventListener("popstate", onHistoryMove);
  }, []);

  return (
    <main className="pageRoot">
      <GameLook
        mediaId={
          board?.ranking.mediaId ?? (link && titleMediaId(link.type, link.id))
        }
      />
      <SavedListsButton
        container={headerActions}
        ref={savedButton}
        count={saves.length}
        added={newList}
        onClick={openSaved}
      />
      <Suspense fallback={<LinearProgress />}>
        <Activity mode={board || link ? "hidden" : "visible"}>
          <ViewTransition enter="picker-in" exit="picker-out" default="none">
            <div className="picker">
              <PickerHeader
                mode={mode}
                onChangeMode={(next) => {
                  if (next !== "characters") setSelected(undefined);
                  setMode(next);
                }}
                onAnimeIntent={() => prefetchCollections(queryClient)}
              />
              {mode === "anything" && (
                <CategoryPicker
                  onIntent={preloadBoard}
                  onStart={(next, button, pick) => {
                    origin.current = { button, scroll: window.scrollY };
                    setOpened({ from: "categories", pick, ranking: next });
                  }}
                />
              )}
              {mode === "anime" && (
                <AnimeCollections
                  onStart={(next, button, pick) => {
                    origin.current = { button, scroll: window.scrollY };
                    setOpened({ from: "collections", pick, ranking: next });
                  }}
                />
              )}
              <div hidden={mode !== "characters"}>
                <p className="intro">
                  Choose a title, then drag your favorite characters into tiers.
                </p>
                <SearchBar
                  searchType={type}
                  onChangeSearchType={(next) => {
                    if (next === type) return;
                    setType(next);
                    // The same search carries over when the new type allows it.
                    if (searchProblem(next, term)) setTerm("");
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
                    {searched
                      ? `Results for “${term}”`
                      : `${isMenu ? "All" : "Suggested"} ${categories[type]}`}
                  </h2>
                  {searched && (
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
                {noMatches && (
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
                  illustrated={!searched && type === SearchType.TVshow}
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
                    aria-expanded={expanded}
                    onClick={() => setExpanded(!expanded)}
                  >
                    {expanded ? "Show fewer" : "More suggestions"}
                  </Button>
                )}
              </div>
              <SourceCredit />
            </div>
          </ViewTransition>
        </Activity>
        {link && !board && (
          <div className="boardView">
            <Button startIcon={<ArrowBack />} onClick={leave}>
              {backTo()}
            </Button>
            {linked.isFetching || cast.isFetching ? (
              <LinearProgress aria-label="Loading title" />
            ) : (
              <QueryError
                query={linked.isError ? linked : cast}
                message="Could not load this title. Check the address or try again."
              />
            )}
            {cast.data?.length === 0 && linked.data && (
              <Alert severity="info">
                {linked.data.label} has no characters available.
              </Alert>
            )}
          </div>
        )}
        {board && (
          <ViewTransition enter="board-in" exit="board-out" default="none">
            <div className="boardView">
              <div className="boardBar">
                <Button startIcon={<ArrowBack />} onClick={goBack}>
                  {backTo(board.from)}
                </Button>
                {gachaGameId(board.ranking.mediaId) !== undefined && (
                  // The board works without it.
                  <ErrorBoundary key={board.ranking.mediaId} fallback={null}>
                    <GameStage mediaId={board.ranking.mediaId} />
                  </ErrorBoundary>
                )}
              </div>
              <ErrorBoundary
                key={board.ranking.mediaId}
                fallback={
                  <BoardCrash
                    mediaId={board.ranking.mediaId}
                    onCrashed={setCrashed}
                  />
                }
              >
                <Tierlist
                  ranking={board.ranking}
                  pick={board.pick}
                  onDirty={setDirty}
                  onSynced={(initial) => {
                    markSaved();
                    refreshSaves();
                    const last = lastBoard.current;
                    if (last)
                      lastBoard.current = {
                        ...last,
                        ranking: { ...last.ranking, initial },
                      };
                  }}
                  askToLeave={askToLeave}
                  onLeave={() => {
                    if (nextList.current) openList(nextList.current);
                    else leave();
                  }}
                  onStay={() => setAskToLeave(false)}
                  saved={saves.some(
                    ({ mediaId }) => mediaId === board.ranking.mediaId,
                  )}
                  controls={boardControls}
                  onFirstSave={(button, tiers) => {
                    const { x, y, width, height } =
                      button.getBoundingClientRect();
                    setNewList({
                      id: (newList?.id ?? 0) + 1,
                      tiers,
                      from: { x: x + width / 2, y: y + height / 2 },
                    });
                  }}
                />
              </ErrorBoundary>
            </div>
          </ViewTransition>
        )}
      </Suspense>
      <SavedLists
        open={savedOpen}
        saves={saves}
        onPicker={!nextBoard && !link}
        onChange={refreshSaves}
        onClose={() => setSavedOpen(false)}
        onResume={resumeList}
      />
    </main>
  );
}
