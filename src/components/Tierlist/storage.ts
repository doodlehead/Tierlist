import type { Board } from "./boardReducer";
import { getSaveVersion, restoreBoard, SaveFormatError } from "./migrations";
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
      "This tierlist contains invalid data and could not be saved."
    );
  localStorage.setItem(mediaId, JSON.stringify(result.data));
}

export function loadBoard(mediaId: string): Board | null {
  const raw = localStorage.getItem(mediaId);
  if (raw === null) return null;
  const data: unknown = JSON.parse(raw);
  return restoreBoard(data);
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
