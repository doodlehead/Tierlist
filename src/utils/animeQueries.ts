import type { QueryClient, QueryFunctionContext } from "@tanstack/react-query";
import { charts } from "./animeBoards";
import { getAnimeCollection, getSeasonPreview } from "./media";
import { seasons, type AnimeChart, type AnimeSeason } from "./Tenrai";

// The tiles show these covers first, so they are worth loading early.
export const FRONT_COVERS = 3;

// Checked while a request waits, so a prefetch jumps the queue once its view opens.
const isOnScreen =
  ({ client, queryKey }: QueryFunctionContext) =>
  () =>
    !!client.getQueryCache().find({ queryKey })?.isActive();

export function currentSeason(): AnimeSeason {
  const now = new Date();
  return {
    year: now.getFullYear(),
    season: seasons[Math.floor(now.getMonth() / 3)],
    continuing: true,
  };
}

// Load the longest chart once. Every shorter size is its first titles.
export function chartQuery(chart: AnimeChart) {
  return {
    queryKey: ["anime-chart", chart],
    queryFn: (context: QueryFunctionContext) =>
      getAnimeCollection(chart, 100, context.signal, isOnScreen(context)),
  };
}

export function seasonPreviewQuery(target: AnimeSeason) {
  const pastYear = target.year < new Date().getFullYear();
  return {
    queryKey: ["anime-season", target],
    queryFn: (context: QueryFunctionContext) =>
      getSeasonPreview(target, context.signal, isOnScreen(context)),
    // Past seasons are historical catalogs that rarely change.
    staleTime: pastYear ? Infinity : 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  };
}

// Resolves once the front covers can paint. A broken cover doesn't hold up the rest.
export function loadFrontCovers(items: { imageUrl: string }[]) {
  return Promise.all(
    items.slice(0, FRONT_COVERS).map(({ imageUrl }) => {
      const image = new Image();
      image.src = imageUrl;
      return image.decode().catch(() => {});
    })
  );
}

function savesData() {
  const { connection } = navigator as { connection?: { saveData?: boolean } };
  return !!connection?.saveData;
}

// Prefetch failures stay quiet. Opening the view tries again and shows any error.
export async function prefetchSeason(client: QueryClient, target: AnimeSeason) {
  if (savesData()) return;
  try {
    const { highlights } = await client.fetchQuery(seasonPreviewQuery(target));
    await loadFrontCovers(highlights);
  } catch {
    return;
  }
}

async function prefetchChart(client: QueryClient, chart: AnimeChart) {
  if (savesData()) return;
  try {
    await loadFrontCovers(await client.fetchQuery(chartQuery(chart)));
  } catch {
    return;
  }
}

export function prefetchCollections(client: QueryClient) {
  for (const { id } of charts) void prefetchChart(client, id);
  void prefetchSeason(client, currentSeason());
}
