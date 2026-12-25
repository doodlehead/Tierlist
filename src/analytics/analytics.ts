import { ideas } from "../components/CustomLists/ideas";
import type { PickerSource } from "../pages/boardHistory";
import { parseCollectionId } from "../utils/animeBoards";
import type { SearchType } from "../utils/common";
import { customMediaId } from "../utils/customLists";
import { parseTitleMediaId } from "../utils/mediaIds";

interface BoardProperties {
  kind: SearchType | "Collection" | "Custom";
  title?: string;
}

// Everything the app counts. Never add anything that someone typed, such as a
// search, a category or a tier's name. The privacy note in Header.tsx says so.
interface Events {
  board_opened: BoardProperties & { from: PickerSource };
  // The first item someone ranks on a board that had none.
  ranking_started: BoardProperties;
  ranking_saved: BoardProperties & { replaced: boolean };
  image_downloaded: BoardProperties & { format: string };
  link_shared: BoardProperties & {
    method: "share menu" | "copied" | "copied by hand";
  };
  shared_ranking_viewed: BoardProperties;
  search_empty: { kind: SearchType };
  custom_list_requested: {
    // One of the app's own ideas. Missing when the category was typed.
    idea?: string;
    result: "made" | "empty" | "failed";
  };
  game_theme_switched: { game?: string; on: boolean };
}

const key = import.meta.env.VITE_POSTHOG_KEY;
let client: Promise<typeof import("./posthog").default | undefined> | undefined;

// Does nothing without a key, so development and forks never send anything.
export function startAnalytics() {
  if (!key) return;
  // Listens right away. The first errors wait for PostHog to load.
  window.addEventListener("error", ({ error }: ErrorEvent) => {
    // Browser notices and other sites' scripts come without an error.
    if (error) trackError(error, "page");
  });
  window.addEventListener("unhandledrejection", ({ reason }) =>
    trackError(reason, "page"),
  );
  // Give the first screen a head start.
  client = new Promise((resolve) => setTimeout(resolve, 1000))
    .then(() => import("./posthog"))
    .then(({ default: posthog, start }) => {
      start(key);
      return posthog;
    })
    // The app works without it.
    .catch(() => undefined);
}

export function track<Name extends keyof Events>(
  name: Name,
  properties: Events[Name],
) {
  void client?.then((posthog) => posthog?.capture(name, properties));
}

// One broken page can fail over and over. The first few say enough.
let errorsLeft = 10;

// "screen" is a part of the app that was replaced by a message.
export function trackError(
  error: unknown,
  where: "page" | "screen" | "download",
) {
  if (errorsLeft-- <= 0) return;
  void client?.then((posthog) => posthog?.captureException(error, { where }));
}

const ideaIds = new Set(ideas.map(({ category }) => customMediaId(category)));

// A custom list's title is what someone typed, unless it came from an idea.
export function describeBoard(mediaId: string, title: string): BoardProperties {
  const type = parseTitleMediaId(mediaId)?.type;
  if (type) return { kind: type, title };
  if (parseCollectionId(mediaId)) return { kind: "Collection", title };
  return ideaIds.has(mediaId) ? { kind: "Custom", title } : { kind: "Custom" };
}
