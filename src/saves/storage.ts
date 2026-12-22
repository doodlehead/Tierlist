import type { CharacterDragItem } from "../utils/common";
import type { Board } from "../components/Tierlist/boardReducer";
import { getSaveVersion, restoreSave, SaveFormatError } from "./migrations";
import { saveSchema, saveVersion } from "./saveSchemas";

export const storageUnavailable =
  "Browser storage is unavailable. Your changes cannot be saved.";

export function getSaveStatus(mediaId: string) {
  try {
    return localStorage.getItem(mediaId) === null ? "empty" : "saved";
  } catch {
    return "unavailable";
  }
}

export interface SaveInfo {
  title: string;
  imageUrl?: string;
}

// Everything the board needs to open a fresh cast or a save.
export interface Ranking {
  // Also the storage key for this ranking's save.
  mediaId: string;
  title: string;
  info?: SaveInfo;
  anime: boolean;
  initial: CharacterDragItem[] | Board;
}

export function serializeBoard(board: Board, info?: SaveInfo) {
  // Zod strips runtime tier IDs and Sortable's transient flags from the snapshot.
  const result = saveSchema.safeParse({
    version: saveVersion,
    savedAt: new Date().toISOString(),
    title: info?.title,
    imageUrl: info?.imageUrl,
    tiers: board.tiers,
    unranked: board.unranked,
  });
  if (!result.success)
    throw new SaveFormatError(
      "This tierlist contains invalid data and could not be saved.",
    );
  return JSON.stringify(result.data);
}

export function saveBoard(mediaId: string, board: Board, info?: SaveInfo) {
  const existing = localStorage.getItem(mediaId);
  if (existing !== null) {
    // An older tab must not overwrite a save from a newer app version.
    try {
      getSaveVersion(JSON.parse(existing));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  localStorage.setItem(mediaId, serializeBoard(board, info));
}

export function loadBoard(mediaId: string): Board | null {
  const raw = localStorage.getItem(mediaId);
  if (raw === null) return null;
  return restoreSave(JSON.parse(raw)).board;
}

type StoredSave =
  | { status: "empty" | "unavailable" }
  | { status: "saved"; board: Board; savedAt?: string }
  | { status: "unreadable"; message: string };

// Everything the board says about a save, including why it can't be opened.
export function readSave(mediaId: string): StoredSave {
  const status = getSaveStatus(mediaId);
  if (status !== "saved") return { status };
  try {
    const { board, savedAt } = restoreSave(
      JSON.parse(localStorage.getItem(mediaId) ?? ""),
    );
    return { status, board, savedAt };
  } catch (error) {
    return { status: "unreadable", message: storageErrorMessage(error) };
  }
}

export function storageErrorMessage(error: unknown) {
  if (error instanceof SaveFormatError) return error.message;
  if (error instanceof SyntaxError) {
    return "This saved tierlist is corrupted and could not be loaded.";
  }
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return "Your browser storage is full. Free up space and try again.";
  }
  return storageUnavailable;
}
