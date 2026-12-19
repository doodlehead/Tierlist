import { Box, ButtonBase } from "@mui/material";
import DragIndicator from "@mui/icons-material/DragIndicator";
import EditOutlined from "@mui/icons-material/EditOutlined";
import { makeStyles, createStyles } from "@mui/styles";
import { ReactSortable } from "react-sortablejs";
import CharacterTile from "./CharacterTile";
import { CharacterDragItem } from "../../utils/common";

const useStyles = makeStyles(() =>
  createStyles({
    list: {
      flex: 1,
      minWidth: 0,
      display: "flex",
      flexWrap: "wrap",
      background: "linear-gradient(to right, rgba(0, 0, 0, 0.5), transparent)",
    },
  })
);

interface Props {
  name: string;
  listItems: CharacterDragItem[];
  labelColour: string;
  onTierChange: (list: CharacterDragItem[]) => void;
  onEdit: () => void;
  position: number;
  count: number;
  onMove: (offset: number) => void;
}

const Tier = ({
  name,
  listItems,
  labelColour,
  onTierChange,
  onEdit,
  position,
  count,
  onMove,
  ...sortableProps
}: Props) => {
  const classes = useStyles();

  return (
    <Box
      {...sortableProps}
      role="group"
      aria-label={`Tier ${name}`}
      sx={{
        display: "flex",
        minHeight: "var(--image-tile-size)",
        margin: "8px",
        border: `2px solid ${labelColour}`,
        borderRadius: "8px",
      }}
    >
      <ButtonBase
        aria-label={`Edit tier ${name}`}
        title="Rename or remove tier"
        onClick={onEdit}
        sx={{
          flex: "0 0 var(--image-tile-size)",
          backgroundColor: labelColour,
          borderRadius: "4px 0 0 4px",
          padding: "16px 4px",
          color: "white",
          WebkitTextStroke: name.length <= 3 ? "1px black" : "0.4px black",
          textShadow: "0 1px 3px black",
          font: name.length <= 3 ? "800 32px Arial" : "700 16px Arial",
          overflowWrap: "anywhere",
          "&:focus-visible": { outline: "2px solid white" },
        }}
      >
        <span>{name}</span>
        <EditOutlined
          data-tier-control=""
          sx={{
            position: "absolute",
            bottom: 3,
            right: 3,
            fontSize: 15,
            color: "#202225",
            filter: "drop-shadow(0 0 1px white)",
          }}
        />
      </ButtonBase>
      <ReactSortable
        list={listItems}
        setList={(items, sortable) => {
          // ReactSortable also calls setList during construction, before mount.
          if (sortable) onTierChange(items);
        }}
        className={classes.list}
        group="tierlist"
      >
        {listItems.map((char) => (
          <CharacterTile char={char} key={char.id} />
        ))}
      </ReactSortable>
      {count > 1 && (
        <ButtonBase
          data-tier-control=""
          data-tier-handle=""
          aria-label={`Move tier ${name}, position ${position} of ${count}`}
          aria-keyshortcuts="ArrowUp ArrowDown"
          title="Drag to reorder, use ↑ or ↓, or click to choose a position"
          onClick={onEdit}
          onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            const handle = event.currentTarget;
            onMove(event.key === "ArrowUp" ? -1 : 1);
            requestAnimationFrame(() => handle.focus());
          }}
          disableRipple
          sx={{
            width: 40,
            cursor: "grab",
            touchAction: "none",
            color: "var(--hint)",
            borderRadius: "0 5px 5px 0",
            "&:hover, &:focus-visible": {
              backgroundColor: "rgba(255,255,255,0.12)",
              color: "white",
            },
            "&:active": { cursor: "grabbing" },
          }}
        >
          <DragIndicator />
        </ButtonBase>
      )}
    </Box>
  );
};

export default Tier;
