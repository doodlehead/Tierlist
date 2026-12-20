import { CharacterDragItem, ResultItem, SearchType } from "./common";
import {
  gameInitials,
  getGameCharacters,
  igdbImage,
  searchGames,
} from "./igdb";
import {
  type AnimeChart,
  getTopAnime,
  getTenraiCharacters,
  searchTenrai,
} from "./Tenrai";
import {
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

export async function getAnimeCollection(
  chart: AnimeChart,
  limit: number,
  signal: AbortSignal
): Promise<CharacterDragItem[]> {
  const titles = await getTopAnime(chart, limit, signal);
  return uniqueItems(
    titles.map(({ mal_id, title, images }) => ({
      id: mal_id,
      name: title,
      imageUrl: images?.jpg?.image_url?.trim() || MISSING_IMAGE_PLACEHOLDER,
    }))
  ).slice(0, limit);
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
function uniqueItems(cast: CharacterDragItem[]) {
  const seen = new Set<number>();
  return cast.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
