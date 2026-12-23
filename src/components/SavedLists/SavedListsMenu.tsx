import { useState } from "react";
import type { Ranking } from "../../saves/storage";
import SavedLists from "./SavedLists";
import SavedListsButton from "./SavedListsButton";
import { useSavedLists } from "./useSavedLists";

interface Props {
  container: HTMLElement | null;
  onResume: (ranking: Ranking) => void;
}

// Saved lists for pages with nothing to lose. ListMaker runs its own, since
// opening a list there can leave a board behind.
export default function SavedListsMenu({ container, onResume }: Props) {
  const [saves, refresh] = useSavedLists();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SavedListsButton
        container={container}
        count={saves.length}
        onClick={() => {
          refresh();
          setOpen(true);
        }}
      />
      <SavedLists
        open={open}
        saves={saves}
        onPicker={false}
        onChange={refresh}
        onClose={() => setOpen(false)}
        onResume={onResume}
      />
    </>
  );
}
