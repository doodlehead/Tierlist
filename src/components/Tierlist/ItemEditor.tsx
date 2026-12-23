import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import type { CharacterDragItem } from "../../utils/common";
import { maxItemNameLength, sameName } from "../../utils/customLists";

interface Props {
  item: CharacterDragItem;
  // Everything on the board, ranked or not.
  items: CharacterDragItem[];
  onRename: (name: string) => void;
  onClose: () => void;
}

export default function ItemEditor({ item, items, onRename, onClose }: Props) {
  const [name, setName] = useState(item.name);
  const taken = items.some(
    (other) => other.id !== item.id && sameName(other.name, name),
  );
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="item-title"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && !taken) onRename(name.trim());
        }}
      >
        <DialogTitle id="item-title">Rename item</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Item name"
            value={name}
            error={taken}
            helperText={taken ? "That’s already on this board." : " "}
            slotProps={{ htmlInput: { maxLength: maxItemNameLength } }}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setName(event.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!name.trim() || taken}
          >
            Rename
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
