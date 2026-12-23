import { parseCollectionId } from "../utils/animeBoards";
import { parseCustomId } from "../utils/customLists";
import { SearchType } from "../utils/common";
import { parseTitleMediaId } from "../utils/mediaIds";
import { suggestions } from "../utils/suggestedSearches";
import type { Board } from "../components/Tierlist/boardReducer";
import { restoreSave } from "./migrations";
import { storageErrorMessage } from "./storage";

interface SaveSource {
  kind: string;
  anime: boolean;
  title?: string;
  imageUrl?: string;
  // Present when the provider can supply a missing title.
  lookup?: { type: SearchType; id: number };
}

export interface SavedList extends SaveSource {
  mediaId: string;
  // The exact stored text, so Undo restores the save untouched.
  raw: string;
  savedAt?: string;
  board?: Board;
  error?: string;
}

const kinds: Record<SearchType, string> = {
  [SearchType.TVshow]: "TV show",
  [SearchType.Anime]: "Anime",
  [SearchType.Manga]: "Manga",
  [SearchType.Game]: "Game",
  [SearchType.Gacha]: "Gacha game",
};

// Local storage also holds preferences, so only recognise ranking keys.
function parseMediaId(mediaId: string): SaveSource | undefined {
  const lookup = parseTitleMediaId(mediaId);
  if (lookup) {
    const known = suggestions[lookup.type].find(({ id }) => id === lookup.id);
    return {
      kind: kinds[lookup.type],
      anime: false,
      title: known?.label,
      imageUrl: known?.imageUrl,
      lookup,
    };
  }
  const collection = parseCollectionId(mediaId);
  if (collection)
    return { kind: "Anime titles", anime: true, title: collection.title };
  const custom = parseCustomId(mediaId);
  if (custom) return { kind: "Custom", anime: false, title: custom.title };
}

function readSavedList(mediaId: string, raw: string): SavedList | undefined {
  const source = parseMediaId(mediaId);
  if (!source) return;
  try {
    const { board, title, imageUrl, savedAt } = restoreSave(JSON.parse(raw));
    return {
      ...source,
      mediaId,
      raw,
      board,
      savedAt,
      title: title ?? source.title,
      imageUrl: imageUrl ?? source.imageUrl,
    };
  } catch (error) {
    // Keep unreadable saves visible so people can clear them.
    return { ...source, mediaId, raw, error: storageErrorMessage(error) };
  }
}

export function readSavedLists(): SavedList[] {
  try {
    return Object.keys(localStorage)
      .flatMap(
        (key) => readSavedList(key, localStorage.getItem(key) ?? "") ?? [],
      )
      .sort((a, b) => (b.savedAt ?? "").localeCompare(a.savedAt ?? ""));
  } catch {
    return [];
  }
}

export function deleteSavedList({ mediaId }: SavedList) {
  localStorage.removeItem(mediaId);
}

export function restoreSavedList({ mediaId, raw }: SavedList) {
  // Another tab may have saved this title again since the delete.
  if (localStorage.getItem(mediaId) === null) {
    localStorage.setItem(mediaId, raw);
  }
}
