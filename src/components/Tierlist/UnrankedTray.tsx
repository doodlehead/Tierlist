import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ReactSortable } from "react-sortablejs";
import Button from "@mui/material/Button";
import Add from "@mui/icons-material/Add";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import FilterList from "@mui/icons-material/FilterList";
import PickedTransition from "../PickedTransition";
import { castQuery } from "../../utils/castQuery";
import { gachaGames } from "../../utils/gacha";
import { SearchType, type CharacterDragItem } from "../../utils/common";
import type { CastMember } from "../../utils/media";
import { parseTitleMediaId } from "../../utils/mediaIds";
import {
  availableGroups,
  compareTraits,
  matchesTraits,
  type Selection,
} from "../../utils/rosterFilters";
import AddItem from "./AddItem";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import { characterDragOptions } from "./constants";
import styles from "./Tierlist.module.css";
import filterStyles from "./RosterFilters.module.css";
import { AppliedFilters, FilterPanel, QuickFilters } from "./RosterFilters";
import { keepOrder, matchesFilter, sortTray } from "./trayOrder";

// Smaller casts fit on screen, so finding someone needs no tools.
const largeCast = 12;

interface Props {
  items: CharacterDragItem[];
  anime: boolean;
  mediaId: string;
  // Everyone on the board, ranked or not.
  total: number;
  pick?: string;
  onChange: (items: CharacterDragItem[]) => void;
  onQuickAssign: (target: QuickAssignTarget) => void;
  // Only custom lists can grow.
  onAddItem?: (name: string) => string | undefined;
}

// Boards leave favorites out of saves, so resumed ones ask for the cast again.
function useFavorites(mediaId: string) {
  const { type, id } = parseTitleMediaId(mediaId) ?? {};
  const hasFavorites = type === SearchType.Anime || type === SearchType.Manga;
  const { data } = useQuery({
    ...castQuery(type ?? SearchType.Anime, id ?? 0),
    enabled: hasFavorites,
    select: countFavorites,
  });
  return { hasFavorites, favorites: data };
}

const countFavorites = (cast: CastMember[]) =>
  new Map(cast.map(({ id, favorites }) => [id, favorites ?? 0]));

const indexRoster = (cast: CastMember[]) =>
  new Map(cast.map(({ id, traits }, index) => [id, { index, traits }]));

const noRoster: ReturnType<typeof indexRoster> = new Map();

// Like favorites, traits stay out of saves, so they come from the cast.
function useRoster(mediaId: string) {
  const { type, id } = parseTitleMediaId(mediaId) ?? {};
  const controls =
    type === SearchType.Gacha
      ? gachaGames.find((game) => game.id === id)?.controls
      : undefined;
  const { data: roster = noRoster } = useQuery({
    ...castQuery(SearchType.Gacha, id ?? 0),
    enabled: !!controls,
    select: indexRoster,
  });
  const groups = useMemo(
    () =>
      availableGroups(
        controls?.groups ?? [],
        [...roster.values()].map(({ traits }) => traits ?? {}),
      ),
    [controls, roster],
  );
  return { roster, groups, sorts: controls?.sorts ?? [] };
}

const UnrankedTray = ({
  items,
  anime,
  mediaId,
  total,
  pick,
  onChange,
  onQuickAssign,
  onAddItem,
}: Props) => {
  const tray = useRef<HTMLElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const filterButton = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState("default");
  const [selection, setSelection] = useState<Selection>({});
  // The tray, while the filter panel is open beside it.
  const [filtering, setFiltering] = useState<HTMLElement | null>(null);

  const { favorites, hasFavorites } = useFavorites(mediaId);
  const { roster, groups, sorts } = useRoster(mediaId);
  const shown = useMemo(() => {
    const chosen = sorts.find(({ label }) => label === sort);
    return sortTray(
      items,
      sort,
      favorites,
      chosen && compareTraits(chosen, groups, roster),
    );
  }, [items, sort, favorites, sorts, groups, roster]);
  const query = filter.trim();
  const filters = Object.values(selection).flatMap((chosen) => chosen ?? []);
  const narrowed = !!query || filters.length > 0;
  const matchesName = ({ name }: CharacterDragItem) =>
    !query || matchesFilter(name, query);
  const matches = (item: CharacterDragItem) =>
    matchesName(item) &&
    matchesTraits(roster.get(item.id)?.traits, groups, selection);
  const matching = narrowed ? items.filter(matches).length : items.length;
  const noMatch = items.length > 0 && !matching;
  const filterProps = {
    groups,
    selection,
    characters: items
      .filter(matchesName)
      .map(({ id }) => roster.get(id)?.traits),
    onChange: setSelection,
  };

  // Ranking the last match finishes the search, so show everyone else again.
  const [previousCount, setPreviousCount] = useState(items.length);
  if (items.length !== previousCount) {
    setPreviousCount(items.length);
    if (noMatch && items.length < previousCount) setFilter("");
  }

  // Measure before the first paint, so the tray opens at its final height.
  useLayoutEffect(() => {
    const pool = tray.current?.querySelector("#unranked");
    if (!pool) return;
    const measure = () => setOverflow(pool.scrollHeight > pool.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pool);
    return () => observer.disconnect();
  }, [items.length, matching]);

  const toggle = () => {
    const section = tray.current;
    // Keep the tray in view when collapsing from deep in the page.
    if (expanded && section && section.getBoundingClientRect().top < 0) {
      section.scrollIntoView({ block: "start" });
    }
    setExpanded(!expanded);
  };

  const custom = !!onAddItem;
  const empty = custom && !total;
  const nouns = custom ? "items" : anime ? "anime" : "characters";
  const expandLabel = `Show all unranked ${nouns}`;
  const hint = items.length
    ? custom || groups.length
      ? "Drag or select to rank."
      : `Drag or select a ${anime ? "cover" : "portrait"} to rank it.`
    : empty
      ? "Add everything you want to rank."
      : "All ranked. Drag here to unrank.";

  return (
    <PickedTransition name={pick}>
      <section ref={tray} className={styles.tray} data-expanded={expanded}>
        <div className={styles.trayHeader}>
          <h2>
            Unranked{" "}
            <span aria-live="polite">
              {filters.length > 0 && <b data-tier-control="">{matching} of </b>}
              {items.length}
            </span>
            {overflow && <small data-tier-control="">Scroll for more</small>}
          </h2>
          {(overflow || expanded) && (
            <Button
              className={styles.expandTray}
              data-tier-control=""
              size="small"
              aria-label={expanded ? "Collapse unranked tray" : expandLabel}
              aria-controls="unranked"
              aria-expanded={expanded}
              endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
              onClick={toggle}
            >
              {expanded ? "Collapse" : "Show all"}
            </Button>
          )}
          <p className={styles.trayHint} data-tier-control="">
            {hint}
            {groups.length > 0 && (
              <Button
                ref={filterButton}
                size="small"
                startIcon={<FilterList />}
                aria-label={
                  filters.length ? `Filters, ${filters.length} on` : "Filters"
                }
                title="Filters"
                aria-haspopup="dialog"
                onClick={() => setFiltering(tray.current)}
              >
                <span>Filters</span>
              </Button>
            )}
            {custom && !empty && (
              <Button
                ref={addButton}
                size="small"
                startIcon={<Add />}
                aria-label="Add item"
                title="Add item"
                aria-expanded={adding}
                onClick={() => setAdding(!adding)}
              >
                <span>Add item</span>
              </Button>
            )}
          </p>
          {onAddItem && (adding || empty) && (
            <AddItem
              onAdd={(name) => {
                const problem = onAddItem(name);
                // A filter or the end of a long list would hide it.
                if (!problem) {
                  setAdding(true);
                  setFilter("");
                  tray.current
                    ?.querySelector("#unranked")
                    ?.scrollTo({ top: 0 });
                }
                return problem;
              }}
              onClose={
                empty
                  ? undefined
                  : () => {
                      setAdding(false);
                      addButton.current?.focus();
                    }
              }
            />
          )}
          {total > largeCast && (
            <div className={styles.trayTools} data-tier-control="">
              <input
                type="search"
                aria-label={`Find ${custom ? "an item" : anime ? "an anime" : "a character"}`}
                placeholder="Find by name"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              />
              {/* Anime collections already come ranked by score or popularity. */}
              {!anime && (
                <select
                  aria-label={`Sort ${nouns}`}
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="default">Default order</option>
                  {hasFavorites && (
                    <option value="favorites" disabled={!favorites}>
                      Most favorited
                    </option>
                  )}
                  {sorts.map(({ label }) => (
                    <option key={label}>{label}</option>
                  ))}
                  <option value="alphabetical">Alphabetical</option>
                </select>
              )}
            </div>
          )}
        </div>
        {/* Outside the header, which stays on screen in an expanded tray. */}
        {groups.length > 0 && (
          <div className={filterStyles.filters}>
            <QuickFilters {...filterProps} />
            <AppliedFilters
              {...filterProps}
              // The message below offers it when no one matches.
              clearable={!noMatch}
              onChange={(next) => {
                setSelection(next);
                // The button that was pressed is gone.
                filterButton.current?.focus();
              }}
            />
          </div>
        )}
        {filtering && (
          <FilterPanel
            {...filterProps}
            tray={filtering}
            onClose={() => setFiltering(null)}
          />
        )}
        {/* Stays mounted, so screen readers notice when the message appears. */}
        <div role="status" className={styles.noMatch} data-tier-control="">
          {noMatch && (
            <>
              {anime || custom ? "Nothing" : "No one"} unranked matches{" "}
              {query && `“${query}”`}
              {query && filters.length > 0 && " with "}
              {filters.length > 0 && "these filters"}.
              <Button
                size="small"
                onClick={() => {
                  setFilter("");
                  setSelection({});
                  filterButton.current?.focus();
                }}
              >
                {filters.length > 0 ? "Clear all" : "Clear"}
              </Button>
            </>
          )}
        </div>
        <ReactSortable
          id="unranked"
          {...characterDragOptions}
          list={shown}
          setList={(next, sortable) => {
            // ReactSortable also calls setList during construction, before mount.
            if (sortable)
              onChange(sort === "default" ? next : keepOrder(items, next));
          }}
          className={styles.unrankedList}
        >
          {shown.map((char) => (
            <CharacterTile
              char={char}
              key={char.id}
              // Hidden tiles stay in the list, so exports and drags keep them.
              hidden={narrowed && !matches(char)}
              onQuickAssign={onQuickAssign}
            />
          ))}
        </ReactSortable>
      </section>
    </PickedTransition>
  );
};

export default UnrankedTray;
