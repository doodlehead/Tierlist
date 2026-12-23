import { SearchType } from "./common";
import { parseTitleMediaId, titleMediaId } from "./mediaIds";

// People share these addresses, so keep them stable. vercel.json lists them too.
const segments: Record<SearchType, string> = {
  [SearchType.TVshow]: "tv",
  [SearchType.Anime]: "anime",
  [SearchType.Manga]: "manga",
  [SearchType.Game]: "game",
  [SearchType.Gacha]: "gacha",
};

// A custom list only exists in someone's browser, so its shared address carries
// everything in the link.
export const customListPath = "/list";

// Collections change over time, so only shared ones have an address.
export function boardPath(mediaId: string) {
  const title = parseTitleMediaId(mediaId);
  return title ? `/${segments[title.type]}/${title.id}` : "/";
}

export function parseTitlePath(path: string) {
  const [, segment, id] = /^\/([a-z]+)\/([1-9]\d{0,8})\/?$/.exec(path) ?? [];
  const type = Object.values(SearchType).find(
    (option) => segments[option] === segment,
  );
  return type && parseTitleMediaId(titleMediaId(type, Number(id)));
}
