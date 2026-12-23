import {
  MISSING_IMAGE_PLACEHOLDER,
  SearchType,
  uniqueById,
  type CharacterDragItem,
  type ResultItem,
} from "./common";
import { getGachaGame } from "./gacha";
import type { Traits } from "./rosterFilters";
import {
  gameInitials,
  getGame,
  getGameCharacters,
  igdbImage,
  searchGames,
} from "./igdb";
import {
  getTenraiCharacters,
  getTenraiTitle,
  searchTenrai,
  tenraiImage,
} from "./tenrai";
import { getShow, searchShow, getShowCharacters, tvMazeImage } from "./tvMaze";

const CHAR_PLACEHOLDER_IMG = "https://artworks.thetvdb.com/person/actor.jpg";

const tenraiKind = {
  [SearchType.Anime]: "anime",
  [SearchType.Manga]: "manga",
} as const;

export interface CastMember extends CharacterDragItem {
  // Only anime and manga casts have this.
  favorites?: number;
  // Only gacha characters have these.
  traits?: Traits;
}

const joinDetails = (...parts: (string | number | null | undefined)[]) =>
  parts.filter(Boolean).join(" · ") || undefined;

export async function searchMedia(
  // Every gacha game is on show, so there is nothing to search.
  type: Exclude<SearchType, SearchType.Gacha>,
  term: string,
  signal: AbortSignal,
): Promise<ResultItem[]> {
  if (type === SearchType.TVshow) {
    const shows = await searchShow(term, signal);
    return shows.map(({ show }) => ({
      id: show.id,
      label: show.name,
      imageUrl: tvMazeImage(show) || MISSING_IMAGE_PLACEHOLDER,
      detail: joinDetails(
        show.premiered?.slice(0, 4),
        show.network?.name ?? show.webChannel?.name,
      ),
    }));
  }

  if (type === SearchType.Game) {
    const games = await searchGames(term, signal);
    return games.map(({ id, name, cover, first_release_date: date }) => ({
      id,
      label: name,
      imageUrl: cover ? igdbImage(cover.image_id) : MISSING_IMAGE_PLACEHOLDER,
      detail: joinDetails(date && new Date(date * 1000).getUTCFullYear()),
    }));
  }

  const results = await searchTenrai(tenraiKind[type], term, signal);
  return results.map((item) => ({
    id: item.mal_id,
    label: item.title,
    imageUrl: tenraiImage(item) || MISSING_IMAGE_PLACEHOLDER,
    detail: joinDetails(
      (item.aired ?? item.published)?.from?.slice(0, 4),
      item.type,
    ),
  }));
}

// Older saves only stored a media ID. Look up what to call them.
export async function getTitleInfo(
  type: SearchType,
  id: number,
  signal: AbortSignal,
) {
  if (type === SearchType.TVshow) {
    const show = await getShow(id, signal);
    return {
      title: show.name,
      imageUrl: tvMazeImage(show),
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
  if (type === SearchType.Gacha) {
    const { label, imageUrl } = getGachaGame(id);
    return { title: label, imageUrl };
  }
  const item = await getTenraiTitle(tenraiKind[type], id, signal);
  return {
    title: item.title,
    imageUrl: tenraiImage(item),
  };
}

export async function getCharacters(
  type: SearchType,
  id: number,
  signal: AbortSignal,
): Promise<CastMember[]> {
  let cast: CastMember[];
  if (type === SearchType.TVshow) {
    const credits = await getShowCharacters(id, signal);
    cast = credits.map(({ character, person }) => ({
      id: character.id,
      name: character.name,
      actor: person?.name ?? undefined,
      imageUrl:
        tvMazeImage(character) || tvMazeImage(person) || CHAR_PLACEHOLDER_IMG,
    }));
  } else if (type === SearchType.Game) {
    const characters = await getGameCharacters(id, signal);
    cast = characters.map(({ id, name, mug_shot }) => ({
      id,
      name,
      imageUrl: mug_shot ? igdbImage(mug_shot.image_id) : gameInitials(name),
    }));
  } else if (type === SearchType.Gacha) {
    cast = (await getGachaGame(id).load()).default;
  } else {
    const credits = await getTenraiCharacters(tenraiKind[type], id, signal);
    cast = credits.map(({ character, favorites }) => ({
      id: character.mal_id,
      imageUrl: tenraiImage(character) || CHAR_PLACEHOLDER_IMG,
      name: character.name,
      favorites: favorites ?? 0,
    }));
  }

  return uniqueById(cast);
}
