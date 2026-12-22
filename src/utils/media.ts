import { CharacterDragItem, ResultItem, SearchType } from "./common";
import {
  gameInitials,
  getGame,
  getGameCharacters,
  igdbImage,
  searchGames,
} from "./igdb";
import {
  type AnimeChart,
  type AnimeSeason,
  getSeasonPage,
  getTopAnime,
  getTenraiCharacters,
  getTenraiTitle,
  searchTenrai,
} from "./Tenrai";
import {
  getShow,
  searchShow,
  getShowCharacters,
  MISSING_IMAGE_PLACEHOLDER,
} from "./tvMaze";

const CHAR_PLACEHOLDER_IMG = "https://artworks.thetvdb.com/person/actor.jpg";

const tenraiKind = {
  [SearchType.Anime]: "anime",
  [SearchType.Manga]: "manga",
} as const;

export async function searchMedia(
  type: SearchType,
  term: string,
  signal: AbortSignal
): Promise<ResultItem[]> {
  if (type === SearchType.TVshow) {
    const shows = await searchShow(term, signal);
    return shows.map(({ show }) => ({
      id: show.id,
      label: show.name,
      imageUrl: show.image?.medium?.trim() || MISSING_IMAGE_PLACEHOLDER,
    }));
  }

  if (type === SearchType.Game) {
    const games = await searchGames(term, signal);
    return games.map(({ id, name, cover }) => ({
      id,
      label: name,
      imageUrl: cover ? igdbImage(cover.image_id) : MISSING_IMAGE_PLACEHOLDER,
    }));
  }

  const results = await searchTenrai(tenraiKind[type], term, signal);
  return results.map((item) => ({
    id: item.mal_id,
    label: item.title,
    imageUrl: item.images?.jpg?.image_url?.trim() || MISSING_IMAGE_PLACEHOLDER,
  }));
}

// Older saves only stored a media ID. Look up what to call them.
export async function getTitleInfo(
  type: SearchType,
  id: number,
  signal: AbortSignal
) {
  if (type === SearchType.TVshow) {
    const show = await getShow(id, signal);
    return {
      title: show.name,
      imageUrl: show.image?.medium?.trim() || undefined,
    };
  }
  if (type === SearchType.Game) {
    const game = await getGame(id, signal);
    if (!game) throw new Error("Unknown game");
    return {
      title: game.name,
      imageUrl: game.cover ? igdbImage(game.cover.image_id) : undefined,
    };
  }
  const item = await getTenraiTitle(tenraiKind[type], id, signal);
  return {
    title: item.title,
    imageUrl: item.images?.jpg?.image_url?.trim() || undefined,
  };
}

export interface AnimePreviewItem extends CharacterDragItem {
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
  isUrgent?: () => boolean
): Promise<AnimePreviewItem[]> {
  const titles = await getTopAnime(chart, limit, signal, isUrgent);
  return animeTiles(titles).slice(0, limit);
}

export interface SeasonPreview {
  items: AnimePreviewItem[];
  highlights: CharacterDragItem[];
  total: number;
  more: boolean;
}

const SEASON_CACHE_PREFIX = "tierlist-season-v4:";

function isPastSeason(season: AnimeSeason) {
  return season.year < new Date().getFullYear();
}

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
  isUrgent?: () => boolean
): Promise<SeasonPreview> {
  const cached = readCachedSeason(season);
  if (cached) return cached;
  const first = await getSeasonPage(season, 1, signal, isUrgent);
  // Highlight premieres without changing the popularity order used for ranking.
  const items = animeTiles(first.data);
  const premiereIds = new Set(
    first.data
      .filter(
        (item) => item.year === season.year && item.season === season.season
      )
      .map((item) => item.mal_id)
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
  first: Awaited<ReturnType<typeof getSeasonPreview>>,
  signal: AbortSignal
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
  return uniqueItems(items);
}

function animeTiles(titles: Awaited<ReturnType<typeof getTopAnime>>) {
  return uniqueItems(
    titles.map(
      ({
        mal_id,
        title,
        images,
        year,
        season,
        type,
        episodes,
        score,
        genres,
      }) => ({
        id: mal_id,
        format: type ?? undefined,
        premiere: year
          ? season
            ? season.charAt(0).toUpperCase() + season.slice(1) + " " + year
            : String(year)
          : undefined,
        episodes: episodes ?? undefined,
        score: score ?? undefined,
        genres: genres?.map(({ name }) => name),
        name: title,
        imageUrl: images?.jpg?.image_url?.trim() || MISSING_IMAGE_PLACEHOLDER,
      })
    )
  );
}

export async function getCharacters(
  type: SearchType,
  id: number,
  signal: AbortSignal
): Promise<CharacterDragItem[]> {
  let cast: CharacterDragItem[];
  if (type === SearchType.TVshow) {
    const credits = await getShowCharacters(id, signal);
    cast = credits.map(({ character, person }) => ({
      id: character.id,
      name: character.name,
      actor: person?.name ?? undefined,
      imageUrl:
        character.image?.medium?.trim() ||
        person?.image?.medium?.trim() ||
        CHAR_PLACEHOLDER_IMG,
    }));
  } else if (type === SearchType.Game) {
    const characters = await getGameCharacters(id, signal);
    cast = characters.map(({ id, name, mug_shot }) => ({
      id,
      name,
      imageUrl: mug_shot ? igdbImage(mug_shot.image_id) : gameInitials(name),
    }));
  } else {
    const credits = await getTenraiCharacters(tenraiKind[type], id, signal);
    cast = credits.map(({ character }) => ({
      id: character.mal_id,
      imageUrl:
        character.images?.jpg?.image_url?.trim() || CHAR_PLACEHOLDER_IMG,
      name: character.name,
    }));
  }

  return uniqueItems(cast);
}

// Preserve provider order while keeping drag and save IDs unique.
function uniqueItems<T extends CharacterDragItem>(cast: T[]) {
  const seen = new Set<number>();
  return cast.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
