import { useState } from "react";
import { Box, ButtonBase, ListItemIcon, Menu, MenuItem } from "@mui/material";
import { getContrastRatio } from "@mui/material/styles";
import PaletteOutlined from "@mui/icons-material/PaletteOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutlineOutlined";
import DriveFileRenameOutline from "@mui/icons-material/DriveFileRenameOutline";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUp from "@mui/icons-material/KeyboardArrowUp";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import SwapVert from "@mui/icons-material/SwapVert";
import styles from "./Tierlist.module.css";
import { ReactSortable } from "react-sortablejs";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import type { TierAction } from "./boardReducer";
import { characterDragOptions } from "./constants";
import { CharacterDragItem } from "../../utils/common";

interface Props {
  name: string;
  listItems: CharacterDragItem[];
  labelColour: string;
  onQuickAssign: (target: QuickAssignTarget) => void;
  onTierChange: (list: CharacterDragItem[]) => void;
  onEdit: (action: TierAction) => void;
  position: number;
  count: number;
  onMove: (offset: number) => void;
}

const Tier = ({
  name,
  listItems,
  labelColour,
  onQuickAssign,
  onTierChange,
  onEdit,
  position,
  count,
  onMove,
  ...sortableProps
}: Props) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const chooseAction = (action: TierAction) => {
    setAnchor(null);
    onEdit(action);
  };

  return (
    <Box
      {...sortableProps}
      role="group"
      aria-label={`Tier ${name}`}
      sx={{
        display: "flex",
        backgroundColor: "background.paper",
        border: "1px solid var(--line)",
        borderRadius: "12px",
      }}
    >
      <ButtonBase
        aria-label={`Rename tier ${name}`}
        data-tier-handle={count > 1 ? "" : undefined}
        aria-keyshortcuts={count > 1 ? "ArrowUp ArrowDown" : undefined}
        aria-description={
          count > 1
            ? `Position ${position} of ${count}. Use the up and down arrow keys to reorder.`
            : undefined
        }
        disableRipple
        onKeyDown={(event) => {
          if (
            count < 2 ||
            (event.key !== "ArrowUp" && event.key !== "ArrowDown")
          )
            return;
          event.preventDefault();
          const handle = event.currentTarget;
          onMove(event.key === "ArrowUp" ? -1 : 1);
          requestAnimationFrame(() => handle.focus());
        }}
        onClick={() => onEdit("rename")}
        sx={{
          flex: "0 0 var(--image-tile-size)",
          backgroundColor: labelColour,
          borderRadius: "11px 0 0 11px",
          padding: "var(--tier-label-padding) 4px",
          color:
            getContrastRatio(labelColour, "#121926") < 4.5
              ? "white"
              : "#121926",
          fontSize: name.length <= 3 ? 28 : 15,
          fontWeight: 800,
          lineHeight: 1.15,
          overflowWrap: "anywhere",
          "& > svg": {
            position: "absolute",
            fontSize: 18,
            color:
              getContrastRatio(labelColour, "#121926") < 4.5
                ? "white"
                : "#121926",
            opacity: 0.42,
            pointerEvents: "none",
            transition: "opacity 150ms, transform 150ms",
          },
          "&[data-tier-handle]": {
            cursor: "grab",
            touchAction: "none",
            transition: "filter 150ms, box-shadow 150ms",
            "&:hover, &:focus-visible": {
              filter: "brightness(1.08)",
              boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.65)",
              "& > svg": { opacity: 0.75 },
              "@media (prefers-reduced-motion: no-preference)": {
                "& > svg:first-child": { transform: "translateY(-2px)" },
                "& > svg:last-child": { transform: "translateY(2px)" },
              },
            },
            "&:active": { cursor: "grabbing", filter: "brightness(0.92)" },
          },
          "&:focus-visible": { outline: "2px solid white" },
        }}
      >
        {position > 1 && (
          <KeyboardArrowUp data-tier-control="" sx={{ top: 1 }} />
        )}
        <span>{name}</span>
        {position < count && (
          <KeyboardArrowDown data-tier-control="" sx={{ bottom: 1 }} />
        )}
      </ButtonBase>
      <ReactSortable
        list={listItems}
        setList={(items, sortable) => {
          // ReactSortable also calls setList during construction, before mount.
          if (sortable) onTierChange(items);
        }}
        className={styles.list}
        {...characterDragOptions}
      >
        {listItems.map((char) => (
          <CharacterTile
            char={char}
            key={char.id}
            onQuickAssign={onQuickAssign}
          />
        ))}
      </ReactSortable>
      <ButtonBase
        data-tier-control=""
        sx={{
          flex: "0 0 44px",
          color: "var(--hint)",
          borderRadius: "0 5px 5px 0",
          "&:hover, &:focus-visible, &[aria-expanded=true]": {
            backgroundColor: "action.hover",
            color: "primary.main",
          },
        }}
        aria-label={`Actions for tier ${name}`}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        title="Tier actions"
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <SettingsOutlined fontSize="small" />
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          list: { "aria-label": `Actions for tier ${name}` },
          paper: { sx: { minWidth: 168 } },
        }}
      >
        <MenuItem onClick={() => chooseAction("rename")}>
          <ListItemIcon>
            <DriveFileRenameOutline fontSize="small" />
          </ListItemIcon>
          Rename
        </MenuItem>
        <MenuItem onClick={() => chooseAction("color")}>
          <ListItemIcon>
            <PaletteOutlined fontSize="small" />
          </ListItemIcon>
          Change color
        </MenuItem>
        <MenuItem disabled={count < 2} onClick={() => chooseAction("move")}>
          <ListItemIcon>
            <SwapVert fontSize="small" />
          </ListItemIcon>
          Move
        </MenuItem>
        <MenuItem
          onClick={() => chooseAction("delete")}
          sx={{
            color: "error.main",
            borderTop: 1,
            borderColor: "divider",
            mt: 0.5,
          }}
        >
          <ListItemIcon sx={{ color: "inherit" }}>
            <DeleteOutline fontSize="small" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default Tier;
