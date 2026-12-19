import { useRef } from "react";
import { makeStyles, createStyles } from "@mui/styles";
import { CharacterDragItem } from "../../utils/common";

const useStyles = makeStyles(() =>
  createStyles({
    characterTile: {
      position: "relative",
      display: "flex",
      alignItems: "flex-start",
      padding: 0,
      border: 0,
      background: "transparent",
      color: "inherit",
      font: "inherit",
      "&:focus-visible": {
        outline: "3px solid white",
        zIndex: 2,
      },
      outline: "1px solid var(--lighter-grey)",
      height: "var(--image-tile-size)",
      overflow: "hidden",
      cursor: "pointer",
      WebkitTouchCallout: "none",
      userSelect: "none",
    },
    characterTile__name: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 1,
      fontSize: 10,
      fontWeight: 500,
      whiteSpace: "nowrap",
      textOverflow: "ellipsis",
      overflow: "hidden",
      backgroundColor: "rgb(20, 20, 20, 0.65)",
      padding: "3px 4px",
    },
    characterTile__image: {
      width: "var(--image-tile-size)",
      height: "auto",
    },
    "@media only screen and (min-width: 768px)": {
      characterTile__name: {
        fontSize: 14,
      },
    },
  })
);

export interface QuickAssignTarget {
  char: CharacterDragItem;
  position: { top: number; left: number };
}

interface CharacterTileProps {
  onQuickAssign: (target: QuickAssignTarget) => void;
  char: CharacterDragItem;
}

const CharacterTile = ({ char, onQuickAssign }: CharacterTileProps) => {
  const classes = useStyles();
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
      className={classes.characterTile}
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
      <span className={classes.characterTile__name}>{char.name}</span>
      <img
        alt={char.name}
        src={char.imageUrl}
        className={classes.characterTile__image}
      />
    </button>
  );
};

export default CharacterTile;
