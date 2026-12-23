import { useContext, useState } from "react";
import MessageContext from "../../contexts/MessageContext";
import {
  readSave,
  saveBoard,
  type SaveInfo,
  storageErrorMessage,
} from "../../saves/storage";
import type { Board } from "./boardReducer";

interface Options {
  entry: "fresh" | "resumed" | "prompt";
  // The board opened with unsaved work from an earlier visit.
  draftRestored: boolean;
  mediaId: string;
  // The save is still there. The saved lists panel can delete it.
  saved: boolean;
  info?: SaveInfo;
  board: Board;
  // The board now matches this save, whether it was just written or opened.
  onSynced: (board: Board) => void;
  onDiscard: () => void;
}

// Tracks how the board relates to the one save its title can have.
export function useBoardSave({
  entry,
  draftRestored,
  mediaId,
  saved,
  info,
  board,
  onSynced,
  onDiscard,
}: Options) {
  const showMessage = useContext(MessageContext);
  // ListMaker keys the board by media ID, so switching titles starts over.
  const [save, setSave] = useState(() => readSave(mediaId));
  const [opened, setOpened] = useState(
    entry === "resumed" && save.status === "saved",
  );
  const [declined, setDeclined] = useState(entry === "fresh");
  const [restored, setRestored] = useState(draftRestored);

  // A save this board would replace without showing it first.
  const unopened =
    !opened &&
    saved &&
    (save.status === "saved" || save.status === "unreadable");

  const sync = (next: Board, savedAt?: string) => {
    setSave({ status: "saved", board: next, savedAt });
    setOpened(true);
    setRestored(false);
    onSynced(next);
  };

  return {
    save,
    opened,
    unopened,
    restored,
    offered: unopened && !declined && !restored,
    decline: () => setDeclined(true),
    // Returns whether the board is safely stored.
    write: () => {
      try {
        saveBoard(mediaId, board, info);
      } catch (error) {
        showMessage({ text: storageErrorMessage(error), severity: "error" });
        return false;
      }
      sync(board);
      return true;
    },
    resume: () => {
      // Another tab may have changed the save since this board opened.
      const latest = readSave(mediaId);
      if (latest.status === "saved") sync(latest.board, latest.savedAt);
      else setSave(latest);
    },
    discard: () => {
      setRestored(false);
      onDiscard();
    },
  };
}
