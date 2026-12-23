import { SearchType } from "./common";

// Character saves use these prefixes in their storage keys. Keep them stable,
// including the missing dash for manga.
const prefixes: Record<SearchType, string> = {
  [SearchType.TVshow]: "tv-",
  [SearchType.Anime]: "anime-",
  [SearchType.Manga]: "manga",
  [SearchType.Game]: "game-",
  [SearchType.Gacha]: "gacha-",
};

export function titleMediaId(type: SearchType, id: number) {
  return prefixes[type] + id;
}

export function parseTitleMediaId(mediaId: string) {
  for (const type of Object.values(SearchType)) {
    const prefix = prefixes[type];
    const id = mediaId.slice(prefix.length);
    if (mediaId.startsWith(prefix) && /^\d+$/.test(id))
      return { type, id: Number(id) };
  }
}
