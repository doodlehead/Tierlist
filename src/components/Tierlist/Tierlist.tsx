import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { ReactSortable } from "react-sortablejs";
import { boardReducer, createBoard, sameRanking } from "./boardReducer";
import BoardToolbar from "./BoardToolbar";
import type { QuickAssignTarget } from "./CharacterTile";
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
}

// How the toolbar should treat a save that already exists for this title.
function boardEntry({ initial, anime }: Ranking) {
  if (!Array.isArray(initial)) return "resumed";
  // Anime collections offer the save before the board opens.
  return anime ? "fresh" : "prompt";
}

const Tierlist = ({ ranking, pick, onDirty }: TierlistProps) => {
  const { title, mediaId, info, initial, anime } = ranking;
  const tierlistEl = useRef<HTMLDivElement>(null);
  // The reducer owns rankings. Open menus and dialogs are local UI state.
  const [board, dispatch] = useReducer(boardReducer, initial, (source) =>
    Array.isArray(source) ? createBoard(source, anime) : source,
  );
  const heading = useRef<HTMLHeadingElement>(null);

  // Effects wait for the opening transition. Layout effects run as it starts.
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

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
              entry={boardEntry(ranking)}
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
        <div className={styles.workspace}>
          <TrayResizeHandle />
          <UnrankedTray
            items={board.unranked}
            anime={anime}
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
