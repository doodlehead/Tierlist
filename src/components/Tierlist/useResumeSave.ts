import { useContext } from "react";
import MessageContext from "../../contexts/MessageContext";
import { loadBoard, storageErrorMessage } from "./storage";

// Reads a save picked outside the board. Explains why when it can't be opened.
export function useResumeSave() {
  const showMessage = useContext(MessageContext);
  return (mediaId: string) => {
    try {
      const board = loadBoard(mediaId);
      if (!board)
        showMessage({
          text: "This save is no longer available.",
          severity: "warning",
        });
      return board;
    } catch (error) {
      showMessage({ text: storageErrorMessage(error), severity: "error" });
      return null;
    }
  };
}
