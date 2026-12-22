import { chartBoard, charts, seasonBoard } from "../../utils/animeBoards";
import { SearchType } from "../../utils/common";
import { suggestions } from "../../utils/SuggestedSearches";
import type { AnimeSeason } from "../../utils/Tenrai";
import type { Board } from "./boardReducer";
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

const titlePrefixes = [
  { pattern: /^tv-(\d+)$/, type: SearchType.TVshow, kind: "TV show" },
  { pattern: /^anime-(\d+)$/, type: SearchType.Anime, kind: "Anime" },
  { pattern: /^manga(\d+)$/, type: SearchType.Manga, kind: "Manga" },
  { pattern: /^game-(\d+)$/, type: SearchType.Game, kind: "Game" },
];
const seasonPattern =
  /^anime-season-(\d{4})-(winter|spring|summer|fall)-(inclusive|premieres)-(\d+|All)$/;
const chartPattern = /^anime-chart-(rated|popular)-(\d+)$/;

// Local storage also holds preferences, so only recognise ranking keys.
function parseMediaId(mediaId: string): SaveSource | undefined {
  for (const { pattern, type, kind } of titlePrefixes) {
    const match = pattern.exec(mediaId);
    if (!match) continue;
    const id = Number(match[1]);
    const known = suggestions[type].find((item) => item.id === id);
    return {
      kind,
      anime: false,
      title: known?.label,
      imageUrl: known?.imageUrl,
      lookup: { type, id },
    };
  }
  const season = seasonPattern.exec(mediaId);
  if (season) {
    const [, year, name, filter, size] = season;
    const { title } = seasonBoard(
      {
        year: Number(year),
        season: name as AnimeSeason["season"],
        continuing: filter === "inclusive",
      },
      size === "All" ? size : Number(size)
    );
    return { kind: "Anime titles", anime: true, title };
  }
  const chart = chartPattern.exec(mediaId);
  const option = charts.find(({ id }) => id === chart?.[1]);
  if (chart && option) {
    const { title } = chartBoard(option, Number(chart[2]));
    return { kind: "Anime titles", anime: true, title };
  }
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
        (key) => readSavedList(key, localStorage.getItem(key) ?? "") ?? []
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
