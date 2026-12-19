import { useRef } from "react";
import styles from "./Tierlist.module.css";
import { CharacterDragItem } from "../../utils/common";

export interface QuickAssignTarget {
  char: CharacterDragItem;
  position: { top: number; left: number };
}

interface CharacterTileProps {
  onQuickAssign: (target: QuickAssignTarget) => void;
  char: CharacterDragItem;
}

const CharacterTile = ({ char, onQuickAssign }: CharacterTileProps) => {
  const touchStart = useRef(false);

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
      className={styles.tile}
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
      onClick={(event) => {
        // Keyboard activation has a click count of zero.
        if (touchStart.current || event.detail === 0) openMenu(event);
      }}
    >
      <span className={styles.name}>{char.name}</span>
      <img alt={char.name} src={char.imageUrl} className={styles.image} />
    </button>
  );
};

export default CharacterTile;
