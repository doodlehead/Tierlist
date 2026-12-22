import { loadDraft } from "../saves/drafts";
import { loadBoard, type Ranking } from "../saves/storage";

export interface OpenBoard {
  from: "collections" | "saved lists" | "results" | "search";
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
}

export function readEntry(state: unknown = history.state) {
  if (state && typeof state === "object" && "board" in state)
    return state.board as BoardEntry | undefined;
}

// Lets the browser's Back button close the board instead of leaving the site.
export function pushEntry({ from, ranking }: OpenBoard) {
  const current = readEntry();
  if (current?.ranking.mediaId === ranking.mediaId) return;
  const { initial, ...rest } = ranking;
  const order = Array.isArray(initial)
    ? initial.map(({ id }) => id)
    : undefined;
  // ListMaker restores scroll itself, once the views have switched.
  history.scrollRestoration = "manual";
  const state = { ...history.state, board: { from, ranking: rest, order } };
  // A board opened from another takes its place, so Back still leads to the picker.
  if (current) history.replaceState(state, "");
  else history.pushState(state, "");
}

// Once a fresh cast is saved, a reload should compare against that save.
export function markSaved() {
  const entry = readEntry();
  if (!entry) return;
  history.replaceState(
    { ...history.state, board: { ...entry, order: undefined } },
    "",
  );
}

// Drops a board entry that has nothing to reopen.
export function clearEntry() {
  history.replaceState({ ...history.state, board: undefined }, "");
}

function readSave(mediaId: string) {
  try {
    return loadBoard(mediaId);
  } catch {
    return null;
  }
}

// After a reload, reopens the board if it had unsaved work.
export function reopenBoard(): OpenBoard | undefined {
  const entry = readEntry();
  const draft = entry && loadDraft(entry.ranking.mediaId);
  if (!draft) return undefined;
  const { from, ranking, order } = entry;
  const save = order ? null : readSave(ranking.mediaId);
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
