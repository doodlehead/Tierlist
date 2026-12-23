import { useContext, useRef } from "react";
import styles from "./Tierlist.module.css";
import { CharacterDragItem } from "../../utils/common";
import TileFace from "./TileFace";
import { CardContext } from "./useRoster";

export interface QuickAssignTarget {
  char: CharacterDragItem;
  position: { top: number; left: number };
}

interface CharacterTileProps {
  onQuickAssign: (target: QuickAssignTarget) => void;
  char: CharacterDragItem;
  hidden?: boolean;
}

const CharacterTile = ({ char, hidden, onQuickAssign }: CharacterTileProps) => {
  const touchStart = useRef(false);
  const card = useContext(CardContext)?.(char.id);

  const openMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const tile = event.currentTarget;
    tile.focus({ preventScroll: true });
    const rect = tile.getBoundingClientRect();
    const position =
      event.clientX || event.clientY
        ? { left: event.clientX, top: event.clientY }
        : { left: rect.right, top: rect.top };
    onQuickAssign({ char, position });
  };

  return (
    <button
      type="button"
      data-ui="tile"
      data-rarity={card?.rarity}
      className={styles.tile}
      hidden={hidden}
      data-character-id={char.id}
      aria-label={`Quick assign ${char.name}`}
      aria-haspopup="menu"
      title={`Quick assign ${char.name}`}
      onContextMenu={(event) => {
        // A long press is reserved for dragging. A tap opens Quick Assign.
        if (touchStart.current) event.preventDefault();
        else openMenu(event);
      }}
      onPointerDown={(event) => {
        touchStart.current = event.pointerType === "touch";
      }}
      onClick={openMenu}
    >
      <TileFace item={char} />
      {card && card.badges.length > 0 && (
        <span data-ui="badges">
          {card.badges.map(({ name, icon, short, ground }) =>
            icon ? (
              <img
                key={name}
                src={icon}
                alt=""
                data-badge={name}
                draggable={false}
                style={{ background: ground }}
                onError={(event) => event.currentTarget.remove()}
              />
            ) : (
              <b key={name} aria-hidden="true">
                {short}
              </b>
            ),
          )}
        </span>
      )}
    </button>
  );
};

export default CharacterTile;
