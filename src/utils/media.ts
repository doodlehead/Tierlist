import { CharacterDragItem, ResultItem, SearchType } from "./common";
import {
  searchAnime,
  searchManga,
  getAnimeCharacters,
  getMangaCharacters,
} from "./Tenrai";
import {
  searchShow,
  getShowCharacters,
  MISSING_IMAGE_PLACEHOLDER,
} from "./tvMaze";

const CHAR_PLACEHOLDER_IMG = "https://artworks.thetvdb.com/person/actor.jpg";

export async function searchMedia(
  type: SearchType,
  term: string,
  signal: AbortSignal
): Promise<ResultItem[]> {
  if (type === SearchType.TVshow) {
    const { data } = await searchShow(term, signal);
    return data.map(({ show }) => ({
      id: show.id,
      label: show.name,
      imageUrl: show.image?.medium || MISSING_IMAGE_PLACEHOLDER,
    }));
  }

  const search = type === SearchType.Anime ? searchAnime : searchManga;
  const { data } = await search(term, 10, signal);
  return data.data.map((item) => ({
    id: item.mal_id,
    label: item.title,
    imageUrl: item.images.jpg.image_url,
  }));
}

export async function getCharacters(
  type: SearchType,
  id: number,
  signal: AbortSignal
): Promise<CharacterDragItem[]> {
  if (type === SearchType.TVshow) {
    const { data } = await getShowCharacters(id, signal);
    const seen = new Set<number>();
    const cast: CharacterDragItem[] = [];
    for (const { character, person } of data) {
      if (seen.has(character.id)) continue;
      seen.add(character.id);
      cast.push({
        id: character.id,
        name: character.name,
        actor: person.name,
        imageUrl:
          character.image?.medium ||
          person.image?.medium ||
          CHAR_PLACEHOLDER_IMG,
      });
    }
    return cast;
  }

  const getCast =
    type === SearchType.Anime ? getAnimeCharacters : getMangaCharacters;
  const { data } = await getCast(id, signal);
  return data.data.map(({ character }) => ({
    id: character.mal_id,
    imageUrl: character.images.jpg.image_url,
    name: character.name,
  }));
}
