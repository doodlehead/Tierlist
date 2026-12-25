import { loadDraft } from "../saves/drafts";
import { loadBoard, type Ranking } from "../saves/storage";
import type { CharacterDragItem } from "../utils/common";
import { parseCustomId } from "../utils/customLists";
import { boardPath } from "../utils/paths";

export type PickerSource =
  "collections" | "categories" | "saved lists" | "results" | "search";

export interface OpenBoard {
  from: PickerSource;
  // The cover or collection that grows into the tray.
  pick?: string;
  ranking: Ranking;
}

// What a browser history entry remembers about its board.
interface BoardEntry {
  from: OpenBoard["from"];
  ranking: Omit<Ranking, "initial">;
  // The original order of a fresh cast. Missing when a save was resumed.
  order?: number[];
  // A fresh custom list, which has no provider to load it from again.
  items?: CharacterDragItem[];
  // Someone arrived at this address, so Back would leave the site.
  direct?: boolean;
}

export function readEntry(state: unknown = history.state) {
  if (state && typeof state === "object" && "board" in state)
    return state.board as BoardEntry | undefined;
}

// Gives the board its address, and lets the browser's Back button close it.
export function pushEntry({ from, ranking }: OpenBoard) {
  const current = readEntry();
  if (current?.ranking.mediaId === ranking.mediaId) return;
  const { initial, ...rest } = ranking;
  const fresh = Array.isArray(initial) ? initial : undefined;
  const custom = !!parseCustomId(ranking.mediaId);
  const path = boardPath(ranking.mediaId);
  const direct = current ? current.direct : path !== "/" && atPath(path);
  // ListMaker restores scroll itself, once the views have switched.
  history.scrollRestoration = "manual";
  const board: BoardEntry = {
    from,
    ranking: rest,
    order: custom ? undefined : fresh?.map(({ id }) => id),
    items: custom ? fresh : undefined,
    direct,
  };
  const state = { ...history.state, board };
  // A board opened from another takes its place, so Back still leads to the picker.
  if (current || direct) history.replaceState(state, "", path);
  else history.pushState(state, "", path);
}

const atPath = (path: string) => location.pathname.replace(/\/$/, "") === path;

// Once a fresh cast is saved, a reload should compare against that save.
export function markSaved() {
  const entry = readEntry();
  if (!entry) return;
  history.replaceState(
    {
      ...history.state,
      board: { ...entry, order: undefined, items: undefined },
    },
    "",
  );
}

// Turns a board's entry into the picker's.
export function clearEntry() {
  history.replaceState({ ...history.state, board: undefined }, "", "/");
}

function readSave(mediaId: string) {
  try {
    return loadBoard(mediaId);
  } catch {
    return null;
  }
}

// After a reload, reopens the board if it had unsaved work or was saved.
export function reopenBoard(): OpenBoard | undefined {
  const entry = readEntry();
  if (!entry) return undefined;
  const { from, ranking, order, items } = entry;
  // The board brings back its own draft.
  if (items) return { from, ranking: { ...ranking, initial: items } };
  const draft = loadDraft(ranking.mediaId);
  const save = order ? null : readSave(ranking.mediaId);
  if (!draft)
    return save ? { from, ranking: { ...ranking, initial: save } } : undefined;
  const position = new Map(order?.map((id, index) => [id, index]));
  const cast = [
    ...draft.tiers.flatMap(({ items }) => items),
    ...draft.unranked,
  ];
  return {
    // Search results don't survive a reload.
    from: from === "results" ? "search" : from,
    ranking: {
      ...ranking,
      initial:
        save ??
        cast.sort(
          (a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0),
        ),
    },
  };
}
