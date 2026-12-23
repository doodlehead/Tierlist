import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ReactSortable } from "react-sortablejs";
import Button from "@mui/material/Button";
import Add from "@mui/icons-material/Add";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import PickedTransition from "../PickedTransition";
import { castQuery } from "../../utils/castQuery";
import { SearchType, type CharacterDragItem } from "../../utils/common";
import type { CastMember } from "../../utils/media";
import { parseTitleMediaId } from "../../utils/mediaIds";
import AddItem from "./AddItem";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import { characterDragOptions } from "./constants";
import styles from "./Tierlist.module.css";
import { keepOrder, matchesFilter, sortTray, type TraySort } from "./trayOrder";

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
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<TraySort>("default");

  const { favorites, hasFavorites } = useFavorites(mediaId);
  const shown = useMemo(
    () => sortTray(items, sort, favorites),
    [items, sort, favorites],
  );
  const query = filter.trim();
  const noMatch =
    !!query &&
    items.length > 0 &&
    !items.some(({ name }) => matchesFilter(name, query));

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
  }, [items.length, query]);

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
    ? custom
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
            Unranked <span aria-live="polite">{items.length}</span>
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
                  onChange={(event) => setSort(event.target.value as TraySort)}
                >
                  <option value="default">Default order</option>
                  {hasFavorites && (
                    <option value="favorites" disabled={!favorites}>
                      Most favorited
                    </option>
                  )}
                  <option value="alphabetical">Alphabetical</option>
                </select>
              )}
            </div>
          )}
        </div>
        {/* Stays mounted, so screen readers notice when the message appears. */}
        <div role="status" className={styles.noMatch} data-tier-control="">
          {noMatch && (
            <>
              {anime || custom ? "Nothing" : "No one"} unranked matches “{query}
              ”.
              <Button size="small" onClick={() => setFilter("")}>
                Clear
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
              hidden={!!query && !matchesFilter(char.name, query)}
              onQuickAssign={onQuickAssign}
            />
          ))}
        </ReactSortable>
      </section>
    </PickedTransition>
  );
};

export default UnrankedTray;
