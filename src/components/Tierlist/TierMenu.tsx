import { ListItemIcon, Menu, MenuItem } from "@mui/material";
import PaletteOutlined from "@mui/icons-material/PaletteOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutlineOutlined";
import DriveFileRenameOutline from "@mui/icons-material/DriveFileRenameOutline";
import SwapVert from "@mui/icons-material/SwapVert";
import type { TierAction } from "./boardReducer";

interface Props {
  label: string;
  anchor: HTMLElement | null;
  canMove: boolean;
  onChoose: (action: TierAction) => void;
  onClose: () => void;
}

const TierMenu = ({ label, anchor, canMove, onChoose, onClose }: Props) => (
  <Menu
    anchorEl={anchor}
    open={!!anchor}
    onClose={onClose}
    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
    transformOrigin={{ vertical: "top", horizontal: "right" }}
    slotProps={{
      list: { "aria-label": label },
      paper: { sx: { minWidth: 168 } },
    }}
  >
    <MenuItem onClick={() => onChoose("rename")}>
      <ListItemIcon>
        <DriveFileRenameOutline fontSize="small" />
      </ListItemIcon>
      Rename
    </MenuItem>
    <MenuItem onClick={() => onChoose("color")}>
      <ListItemIcon>
        <PaletteOutlined fontSize="small" />
      </ListItemIcon>
      Change color
    </MenuItem>
    <MenuItem disabled={!canMove} onClick={() => onChoose("move")}>
      <ListItemIcon>
        <SwapVert fontSize="small" />
      </ListItemIcon>
      Move
    </MenuItem>
    <MenuItem
      onClick={() => onChoose("delete")}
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
);

export default TierMenu;
