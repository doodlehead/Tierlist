import type { Board } from "../components/Tierlist/boardReducer";
import { restoreSave } from "./migrations";
import { serializeBoard } from "./storage";

// Unsaved work, kept apart from saves until someone saves or discards it.
const draftKey = (mediaId: string) => `draft:${mediaId}`;

export function saveDraft(mediaId: string, board: Board) {
  try {
    localStorage.setItem(draftKey(mediaId), serializeBoard(board));
  } catch {
    // The page still warns before unsaved changes are lost.
  }
}

export function loadDraft(mediaId: string): Board | undefined {
  try {
    const raw = localStorage.getItem(draftKey(mediaId));
    return raw === null ? undefined : restoreSave(JSON.parse(raw)).board;
  } catch {
    return undefined;
  }
}

export function clearDraft(mediaId: string) {
  try {
    localStorage.removeItem(draftKey(mediaId));
  } catch {
    // Nothing was stored.
  }
}
