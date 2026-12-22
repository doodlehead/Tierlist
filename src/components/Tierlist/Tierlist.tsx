import { useEffect, useReducer, useRef, useState } from "react";
import { ReactSortable } from "react-sortablejs";
import Button from "@mui/material/Button";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import type { CharacterDragItem } from "../../utils/common";
import {
  boardReducer,
  createBoard,
  sameRanking,
  type Board,
} from "./boardReducer";
import BoardToolbar from "./BoardToolbar";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import type { SaveInfo } from "./storage";
import { characterDragOptions } from "./constants";
import QuickAssignMenu from "./QuickAssignMenu";
import Tier from "./Tier";
import TierEditor, { type EditorTarget } from "./TierEditor";
import TrayResizeHandle from "./TrayResizeHandle";
import styles from "./Tierlist.module.css";

interface TierlistProps {
  title: string;
  onDirty: (dirty: boolean) => void;
  mediaId: string;
  info?: SaveInfo;
  anime: boolean;
  initial: CharacterDragItem[] | Board;
}

const Tierlist = ({
  title,
  onDirty,
  mediaId,
  info,
  initial,
  anime,
}: TierlistProps) => {
  const tierlistEl = useRef<HTMLDivElement>(null);
  // The reducer owns rankings. Open menus and dialogs are local UI state.
  const [board, dispatch] = useReducer(boardReducer, initial, (source) =>
    Array.isArray(source) ? createBoard(source, anime) : source
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [trayExpanded, setTrayExpanded] = useState(false);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const pool = tray.current?.querySelector("#unranked");
    if (!pool) return;
    const observer = new ResizeObserver(() =>
      setOverflow(pool.scrollHeight > pool.clientHeight)
    );
    observer.observe(pool);
    return () => observer.disconnect();
  }, [board.unranked.length]);

  const [baseline, setBaseline] = useState(board);
  const dirty = !sameRanking(board, baseline);
  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirty]);

  const [target, setTarget] = useState<QuickAssignTarget | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);

  const toggleTray = () => {
    const section = tray.current;
    // Keep the tray in view when collapsing from deep in the page.
    if (trayExpanded && section && section.getBoundingClientRect().top < 0) {
      section.scrollIntoView({ block: "start" });
    }
    setTrayExpanded(!trayExpanded);
  };

  const assignCharacter = (tierId: number | null) => {
    if (!target) return;
    const { char } = target;
    dispatch({ type: "assign", characterId: char.id, tierId });
    setTarget(null);
    // Moving between lists remounts the tile. Focus its new DOM node after render.
    requestAnimationFrame(() => {
      tierlistEl.current
        ?.querySelector<HTMLElement>(`[data-character-id="${char.id}"]`)
        ?.focus();
    });
  };

  return (
    <div>
      <div ref={tierlistEl} className={styles.board} data-anime={anime}>
        <div className={styles.heading}>
          <h1 tabIndex={-1} ref={heading}>
            {title}
          </h1>
          <div data-tier-control="">
            <BoardToolbar
              entry={
                !Array.isArray(initial)
                  ? "resumed"
                  : anime
                  ? "fresh"
                  : "prompt"
              }
              dirty={dirty}
              onSaved={setBaseline}
              title={title}
              mediaId={mediaId}
              info={info}
              board={board}
              boardRef={tierlistEl}
              onAdd={() => setEditor({ action: "add" })}
              onLoad={(board) => {
                setBaseline(board);
                dispatch({ type: "load", board });
              }}
            />
          </div>
        </div>
        {editor && (
          <TierEditor
            editor={editor}
            tiers={board.tiers}
            onSubmit={(edit) => {
              dispatch(edit);
              setEditor(null);
            }}
            onClose={() => setEditor(null)}
          />
        )}
        {target && (
          <QuickAssignMenu
            target={target}
            tiers={board.tiers}
            onAssign={assignCharacter}
            onClose={() => setTarget(null)}
          />
        )}
        <div ref={workspace} className={styles.workspace}>
          <TrayResizeHandle workspace={workspace} />
          <section
            ref={tray}
            className={styles.tray}
            data-expanded={trayExpanded}
          >
            <div className={styles.trayHeader}>
              <h2>
                Unranked <span aria-live="polite">{board.unranked.length}</span>
                {overflow && (
                  <small data-tier-control="">Scroll for more</small>
                )}
              </h2>
              {(overflow || trayExpanded) && (
                <Button
                  className={styles.expandTray}
                  data-tier-control=""
                  size="small"
                  aria-label={
                    trayExpanded
                      ? "Collapse unranked tray"
                      : anime
                      ? "Show all unranked anime"
                      : "Show all unranked characters"
                  }
                  aria-controls="unranked"
                  aria-expanded={trayExpanded}
                  endIcon={trayExpanded ? <ExpandLess /> : <ExpandMore />}
                  onClick={toggleTray}
                >
                  {trayExpanded ? "Collapse" : "Show all"}
                </Button>
              )}
              <p data-tier-control="">
                {board.unranked.length
                  ? anime
                    ? "Drag or select a cover to rank it."
                    : "Drag or select a portrait to rank it."
                  : "All ranked. Drag here to unrank."}
              </p>
            </div>
            <ReactSortable
              id="unranked"
              {...characterDragOptions}
              list={board.unranked}
              setList={(items, sortable) => {
                if (sortable)
                  dispatch({ type: "sortCharacters", tierId: null, items });
              }}
              className={styles.unrankedList}
            >
              {board.unranked.map((char) => (
                <CharacterTile
                  char={char}
                  key={char.id}
                  onQuickAssign={setTarget}
                />
              ))}
            </ReactSortable>
          </section>
          <ReactSortable
            className={styles.rows}
            list={board.tiers}
            setList={(rows, sortable) => {
              if (sortable) dispatch({ type: "sortTiers", tiers: rows });
            }}
            handle="[data-tier-handle]"
            group="tier-rows"
            direction="vertical"
            animation={160}
            fallbackOnBody
            fallbackTolerance={4}
          >
            {board.tiers.map((tier, index) => (
              <Tier
                key={tier.id}
                onEdit={(action) => setEditor({ action, tier })}
                position={index + 1}
                count={board.tiers.length}
                onMove={(offset) =>
                  dispatch({
                    type: "move",
                    id: tier.id,
                    position: index + offset,
                  })
                }
                onTierChange={(items) =>
                  dispatch({ type: "sortCharacters", tierId: tier.id, items })
                }
                name={tier.name}
                listItems={tier.items}
                labelColour={tier.color}
                onQuickAssign={setTarget}
              />
            ))}
          </ReactSortable>
        </div>
      </div>
    </div>
  );
};

export default Tierlist;
