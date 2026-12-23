import { isPastSeason, type AnimeSeason } from "./animeSeasons";
import {
  capitalize,
  MISSING_IMAGE_PLACEHOLDER,
  uniqueById,
  type CharacterDragItem,
} from "./common";
import type { IsUrgent } from "./tenraiQueue";
import {
  getAnimeByIds,
  getSeasonPage,
  getTopAnime,
  tenraiImage,
  type AnimeChart,
} from "./tenrai";

export interface AnimePreviewItem extends CharacterDragItem {
  largeImageUrl?: string;
  format?: string;
  premiere?: string;
  episodes?: number;
  score?: number;
  genres?: string[];
}

export async function getAnimeCollection(
  chart: AnimeChart,
  limit: number,
  signal: AbortSignal,
  isUrgent?: IsUrgent,
): Promise<AnimePreviewItem[]> {
  const titles = await getTopAnime(chart, limit, signal, isUrgent);
  return animeTiles(titles).slice(0, limit);
}

// A shared collection keeps the titles it had. Its own order stays out of the
// tray, where it would give the ranking away.
export async function getSharedCollection(
  mediaId: string,
  ids: number[],
  signal: AbortSignal,
) {
  const order = mediaId.startsWith("anime-chart-rated-") ? "score" : "members";
  return animeTiles(await getAnimeByIds(ids, order, signal));
}

export interface SeasonPreview {
  items: AnimePreviewItem[];
  highlights: CharacterDragItem[];
  total: number;
  more: boolean;
}

const SEASON_CACHE_PREFIX = "tierlist-season-v4:";

function seasonCacheKey({ year, season, continuing }: AnimeSeason) {
  return `${SEASON_CACHE_PREFIX}${year}-${season}-${continuing ? 1 : 0}`;
}

function readCachedSeason(season: AnimeSeason): SeasonPreview | undefined {
  if (!isPastSeason(season)) return undefined;
  try {
    const raw = sessionStorage.getItem(seasonCacheKey(season));
    if (!raw) return undefined;
    return JSON.parse(raw) as SeasonPreview;
  } catch {
    return undefined;
  }
}

function writeCachedSeason(season: AnimeSeason, preview: SeasonPreview) {
  if (!isPastSeason(season)) return;
  try {
    sessionStorage.setItem(seasonCacheKey(season), JSON.stringify(preview));
  } catch {
    // Ignore storage quota or privacy-mode failures.
  }
}

export async function getSeasonPreview(
  season: AnimeSeason,
  signal: AbortSignal,
  isUrgent?: IsUrgent,
): Promise<SeasonPreview> {
  const cached = readCachedSeason(season);
  if (cached) return cached;
  const first = await getSeasonPage(season, 1, signal, isUrgent);
  // Highlight premieres without changing the popularity order used for ranking.
  const items = animeTiles(first.data);
  const premiereIds = new Set(
    first.data
      .filter(
        (item) => item.year === season.year && item.season === season.season,
      )
      .map((item) => item.mal_id),
  );
  const premieres = items.filter((item) => premiereIds.has(item.id));
  const continuing = items.filter((item) => !premiereIds.has(item.id));
  const preview: SeasonPreview = {
    items,
    highlights: [...premieres, ...continuing].slice(0, 8),
    total: first.pagination.items.total,
    more: first.pagination.has_next_page,
  };
  writeCachedSeason(season, preview);
  return preview;
}

// Reuse the first page for every fixed size. Only All needs subsequent pages.
export async function getFullSeason(
  season: AnimeSeason,
  first: SeasonPreview,
  signal: AbortSignal,
) {
  const items = [...first.items];
  let more = first.more;
  for (let page = 2; more; page++) {
    const result = await getSeasonPage(season, page, signal);
    if (!result.data.length || items.length >= first.total)
      throw new Error("Incomplete season");
    items.push(...animeTiles(result.data));
    more = result.pagination.has_next_page;
  }
  return uniqueById(items);
}

function animeTiles(titles: Awaited<ReturnType<typeof getTopAnime>>) {
  return uniqueById(
    titles.map((item): AnimePreviewItem => ({
      id: item.mal_id,
      name: item.title,
      imageUrl: tenraiImage(item) ?? MISSING_IMAGE_PLACEHOLDER,
      largeImageUrl: item.images?.jpg?.large_image_url?.trim() || undefined,
      format: item.type ?? undefined,
      premiere: item.year
        ? capitalize([item.season, item.year].filter(Boolean).join(" "))
        : undefined,
      episodes: item.episodes ?? undefined,
      score: item.score ?? undefined,
      genres: item.genres?.map(({ name }) => name),
    })),
  );
}
