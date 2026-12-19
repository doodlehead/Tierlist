import { useState } from "react";
import {
  TextField,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import TierColorPicker from "./TierColorPicker";
import { defaultTierColor, tierPalette } from "./constants";
import type { BoardTier, TierAction, TierEdit } from "./boardReducer";

export type EditorTarget =
  | { action: "add" }
  | { action: TierAction; tier: BoardTier };

interface Props {
  editor: EditorTarget;
  tiers: BoardTier[];
  onSubmit: (edit: TierEdit) => void;
  onClose: () => void;
}

const TierEditor = ({ editor, tiers, onSubmit, onClose }: Props) => {
  const { action } = editor;
  const tier = action === "add" ? null : editor.tier;
  const index = tier
    ? tiers.findIndex((row) => row.id === tier.id)
    : tiers.length;
  // Each opening mounts a fresh draft. Cancel discards it without a board update.
  const [name, setName] = useState(tier?.name ?? "");
  const [color, setColor] = useState(
    () =>
      tier?.color ??
      tierPalette.find(
        (preset) => !tiers.some((row) => row.color === preset.color)
      )?.color ??
      defaultTierColor(index)
  );
  const [position, setPosition] = useState(index);
  const otherTiers = tiers.filter((row) => row.id !== tier?.id);

  const saveTier = () => {
    if (!name.trim()) return;
    switch (action) {
      case "add":
        onSubmit({ type: action, name: name.trim(), color, position });
        break;
      case "color":
        onSubmit({ type: action, id: editor.tier.id, color });
        break;
      case "rename":
        onSubmit({ type: action, id: editor.tier.id, name: name.trim() });
        break;
      case "move":
        onSubmit({ type: action, id: editor.tier.id, position });
        break;
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="tier-title"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          saveTier();
        }}
      >
        <DialogTitle id="tier-title" sx={{ overflowWrap: "anywhere" }}>
          {action === "add" && "Add tier"}
          {action === "rename" && "Rename tier"}
          {action === "color" && `Change color for “${name}”`}
          {action === "move" && `Move tier “${name}”`}
          {action === "delete" && `Delete tier “${name}”?`}
        </DialogTitle>
        <DialogContent>
          {(action === "add" || action === "rename") && (
            <TextField
              autoFocus
              fullWidth
              margin="dense"
              label="Tier name"
              value={name}
              onFocus={(event) => event.target.select()}
              onChange={(event) => setName(event.target.value)}
            />
          )}
          {(action === "add" || action === "move") && otherTiers.length > 0 && (
            <TextField
              select
              autoFocus={action === "move"}
              fullWidth
              margin="normal"
              label="Position"
              value={position}
              onChange={(event) => setPosition(Number(event.target.value))}
            >
              <MenuItem value={0}>At the top</MenuItem>
              {otherTiers.map((tier, i) => (
                <MenuItem key={tier.id} value={i + 1}>
                  {i + 1 === otherTiers.length
                    ? "At the bottom"
                    : `Below ${tier.name}`}
                </MenuItem>
              ))}
            </TextField>
          )}
          {(action === "add" || action === "color") && (
            <TierColorPicker color={color} onChange={setColor} />
          )}
          {action === "delete" && (
            <DialogContentText>
              {editor.tier.items.length
                ? "The characters in this tier will return to the unranked list."
                : "This empty tier will be removed from your list."}
            </DialogContentText>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} autoFocus={action === "delete"}>
            Cancel
          </Button>
          {action === "delete" ? (
            <Button
              color="error"
              variant="contained"
              onClick={() => onSubmit({ type: "delete", id: editor.tier.id })}
            >
              Delete tier
            </Button>
          ) : (
            <Button
              type="submit"
              variant="contained"
              disabled={
                !name.trim() || (action === "move" && position === index)
              }
            >
              {
                { add: "Add", color: "Apply", rename: "Rename", move: "Move" }[
                  action
                ]
              }
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default TierEditor;
