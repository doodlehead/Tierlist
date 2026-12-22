import { queryOptions, useQuery } from "@tanstack/react-query";
import { parseCollectionId } from "../utils/animeBoards";
import { getSharedCollection } from "../utils/animeTitles";
import { castQuery, titleInfoQuery } from "../utils/castQuery";
import { SearchType, type CharacterDragItem } from "../utils/common";
import { parseTitleMediaId } from "../utils/mediaIds";
import type { Ranking } from "../saves/storage";
import type { SharedTiers, ShareLink } from "./shareLink";

const linkedIds = ({ tiers, unranked }: SharedTiers) => [
  ...tiers.flatMap(({ ids }) => ids),
  ...unranked,
];

const collectionQuery = (mediaId: string, ids: number[]) =>
  queryOptions({
    queryKey: ["shared-collection", mediaId, ids],
    queryFn: ({ signal }) => getSharedCollection(mediaId, ids, signal),
  });

// Fills a link's IDs in with names and pictures from the provider.
export function useSharedRanking({ mediaId, shared }: ShareLink) {
  const title = parseTitleMediaId(mediaId);
  const collection = parseCollectionId(mediaId);
  const ids = shared ? linkedIds(shared) : [];

  const info = useQuery(titleInfoQuery(shared && title));
  const cast = useQuery({
    ...castQuery(title?.type ?? SearchType.TVshow, title?.id ?? 0),
    enabled: !!shared && !!title,
  });
  const titles = useQuery({
    ...collectionQuery(mediaId, ids),
    enabled: !!shared && !!collection,
  });

  const items: CharacterDragItem[] | undefined = title
    ? cast.data
    : titles.data;
  const name = collection?.title ?? info.data?.title;
  const failed = [info, cast, titles].find(({ isError }) => isError);
  if (!shared || !items || !name) return { failed };

  const found = new Map(items.map((item) => [item.id, item]));
  const ranked = new Set(shared.tiers.flatMap((tier) => tier.ids));
  const ranking: Ranking = {
    mediaId,
    title: name,
    info: title && { title: name, imageUrl: info.data?.imageUrl },
    anime: !!collection,
    initial: items,
  };
  return {
    failed,
    ranking,
    tiers: shared.tiers.map(({ name, color, ids }) => ({
      name,
      color,
      items: ids.flatMap((id) => found.get(id) ?? []),
    })),
    unranked: items.filter(({ id }) => !ranked.has(id)).length,
    missing: ids.filter((id) => !found.has(id)).length,
  };
}
