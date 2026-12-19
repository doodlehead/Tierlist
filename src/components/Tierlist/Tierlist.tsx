import { useReducer, useRef, useState } from "react";
import { ReactSortable } from "react-sortablejs";
import type { CharacterDragItem } from "../../utils/common";
import { boardReducer, createBoard } from "./boardReducer";
import BoardToolbar from "./BoardToolbar";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import { characterDragOptions, tierColour } from "./constants";
import QuickAssignMenu from "./QuickAssignMenu";
import Tier from "./Tier";
import TierEditor, { type EditorTarget } from "./TierEditor";
import styles from "./Tierlist.module.css";

interface TierlistProps {
  mediaId: string;
  characterData: CharacterDragItem[];
}

const Tierlist = ({ mediaId, characterData }: TierlistProps) => {
  const tierlistEl = useRef<HTMLDivElement>(null);
  // The reducer owns rankings. Open menus and dialogs are local UI state.
  const [board, dispatch] = useReducer(
    boardReducer,
    characterData,
    createBoard
  );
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
        ?.focus({ preventScroll: true });
    });
  };

  return (
    <div>
      <BoardToolbar
        mediaId={mediaId}
        board={board}
        boardRef={tierlistEl}
        onAdd={() => setEditor({ action: "add" })}
        onLoad={(board) => dispatch({ type: "load", board })}
      />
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
      <div ref={tierlistEl}>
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
              labelColour={tierColour(index)}
              onQuickAssign={setTarget}
            />
          ))}
        </ReactSortable>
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
      </div>
    </div>
  );
};

export default Tierlist;
