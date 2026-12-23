import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type Ref,
} from "react";
import { ReactSortable } from "react-sortablejs";
import {
  boardReducer,
  createBoard,
  sameRanking,
  type Board,
} from "./boardReducer";
import BoardToolbar, { type BoardControls } from "./BoardToolbar";
import type { QuickAssignTarget } from "./CharacterTile";
import { clearDraft, loadDraft, saveDraft } from "../../saves/drafts";
import type { Ranking } from "../../saves/storage";
import QuickAssignMenu from "./QuickAssignMenu";
import Tier from "./Tier";
import TierEditor, { type EditorTarget } from "./TierEditor";
import TrayResizeHandle from "./TrayResizeHandle";
import UnrankedTray from "./UnrankedTray";
import styles from "./Tierlist.module.css";

interface TierlistProps {
  ranking: Ranking;
  // The cover or collection that grows into the tray.
  pick?: string;
  onDirty: (dirty: boolean) => void;
  // The board was saved, or its save was opened.
  onSynced: (board: Board) => void;
  // Someone is trying to leave with unsaved changes.
  askToLeave: boolean;
  onLeave: () => void;
  onStay: () => void;
  // The save is still there. The saved lists panel can delete it.
  saved: boolean;
  controls: Ref<BoardControls>;
  onFirstSave: (button: HTMLElement, tiers: Board["tiers"]) => void;
}

// How the toolbar should treat a save that already exists for this title.
function boardEntry({ initial, anime }: Ranking) {
  if (!Array.isArray(initial)) return "resumed";
  // Anime collections offer the save before the board opens.
  return anime ? "fresh" : "prompt";
}

const Tierlist = ({
  ranking,
  pick,
  onDirty,
  onSynced,
  askToLeave,
  onLeave,
  onStay,
  saved,
  controls,
  onFirstSave,
}: TierlistProps) => {
  const { title, mediaId, info, initial, anime } = ranking;
  const tierlistEl = useRef<HTMLDivElement>(null);
  // The reducer owns rankings. Open menus and dialogs are local UI state.
  // Unsaved work from an earlier visit wins over what was asked for.
  const [start] = useState(() => {
    const board = Array.isArray(initial)
      ? createBoard(initial, anime)
      : initial;
    const draft = loadDraft(mediaId);
    return draft && !sameRanking(draft, board) ? { board, draft } : { board };
  });
  const [board, dispatch] = useReducer(
    boardReducer,
    start.draft ?? start.board,
  );
  const heading = useRef<HTMLHeadingElement>(null);

  // Effects wait for the opening transition. Layout effects run as it starts.
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  const [baseline, setBaseline] = useState(start.board);
  const dirty = !sameRanking(board, baseline);
  useEffect(() => {
    if (dirty) saveDraft(mediaId, board);
    else clearDraft(mediaId);
  }, [dirty, mediaId, board]);
  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirty]);

  const [target, setTarget] = useState<QuickAssignTarget | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);

  // Read out once a character lands somewhere from the menu.
  const [placement, setPlacement] = useState("");

  // The closest character left in the tray, in the order on screen.
  const neighborInTray = (id: number) => {
    const tiles = [
      ...(tierlistEl.current?.querySelectorAll<HTMLElement>(
        "#unranked [data-character-id]",
      ) ?? []),
    ];
    const index = tiles.findIndex(
      (tile) => tile.dataset.characterId === String(id),
    );
    if (index < 0) return undefined;
    const nearby = [
      ...tiles.slice(index + 1),
      ...tiles.slice(0, index).reverse(),
    ];
    // Ranking the last match clears the filter, which brings back the rest.
    return (nearby.find((tile) => !tile.hidden) ?? nearby[0])?.dataset
      .characterId;
  };

  const assignCharacter = (tierId: number | null) => {
    if (!target) return;
    const { char } = target;
    const nextId = tierId === null ? undefined : neighborInTray(char.id);
    dispatch({ type: "assign", characterId: char.id, tierId });
    setTarget(null);
    const name = board.tiers.find(({ id }) => id === tierId)?.name;
    setPlacement(
      name ? `${char.name} placed in ${name}` : `${char.name} unranked`,
    );
    // Ranking from the tray moves on to the next character. Otherwise focus
    // follows this one. Its tile remounts, so look for it after the render.
    requestAnimationFrame(() => {
      tierlistEl.current
        ?.querySelector<HTMLElement>(
          `[data-character-id="${nextId ?? char.id}"]`,
        )
        ?.focus();
    });
  };

  return (
    <div>
      <p role="status" className="srOnly">
        {placement}
      </p>
      <div ref={tierlistEl} className={styles.board} data-anime={anime}>
        <div className={styles.heading}>
          <h1 tabIndex={-1} ref={heading}>
            {title}
          </h1>
          <BoardToolbar
            entry={boardEntry(ranking)}
            draftRestored={!!start.draft}
            dirty={dirty}
            title={title}
            mediaId={mediaId}
            info={info}
            board={board}
            boardRef={tierlistEl}
            onAdd={() => setEditor({ action: "add" })}
            onSynced={(next) => {
              setBaseline(next);
              if (next !== board) dispatch({ type: "load", board: next });
              onSynced(next);
            }}
            onDiscard={() => dispatch({ type: "load", board: baseline })}
            onSettled={() =>
              requestAnimationFrame(() =>
                heading.current?.focus({ preventScroll: true }),
              )
            }
            askToLeave={askToLeave}
            onLeave={onLeave}
            onStay={onStay}
            saved={saved}
            controls={controls}
            onFirstSave={(button) => onFirstSave(button, board.tiers)}
          />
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
        <div className={styles.workspace}>
          <TrayResizeHandle />
          <UnrankedTray
            items={board.unranked}
            anime={anime}
            mediaId={mediaId}
            total={
              board.tiers.reduce((sum, { items }) => sum + items.length, 0) +
              board.unranked.length
            }
            pick={pick}
            onChange={(items) =>
              dispatch({ type: "sortCharacters", tierId: null, items })
            }
            onQuickAssign={setTarget}
          />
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
                tier={tier}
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
