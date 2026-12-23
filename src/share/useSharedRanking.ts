import { queryOptions, useQuery } from "@tanstack/react-query";
import { parseCollectionId } from "../utils/animeBoards";
import { getSharedCollection } from "../utils/animeTitles";
import { castQuery, titleInfoQuery } from "../utils/castQuery";
import { SearchType, type CharacterDragItem } from "../utils/common";
import { parseTitleMediaId } from "../utils/mediaIds";
import { customBoard } from "../utils/customLists";
import { findArticleImages } from "../utils/wikipedia";
import type { Ranking } from "../saves/storage";
import type {
  SharedItem,
  SharedList,
  SharedTiers,
  ShareLink,
} from "./shareLink";

const linkedIds = ({ tiers, unranked }: SharedTiers) => [
  ...tiers.flatMap(({ ids }) => ids),
  ...unranked,
];

const collectionQuery = (mediaId: string, ids: number[]) =>
  queryOptions({
    queryKey: ["shared-collection", mediaId, ids],
    queryFn: ({ signal }) => getSharedCollection(mediaId, ids, signal),
  });

const articleImagesQuery = (list?: SharedList) => {
  const articles = list
    ? [...list.tiers.flatMap(({ items }) => items), ...list.unranked].flatMap(
        ({ article }) => article ?? [],
      )
    : [];
  return queryOptions({
    queryKey: ["article-images", articles],
    queryFn: ({ signal }) => findArticleImages(articles, signal),
    enabled: articles.length > 0,
    retry: false,
  });
};

// A custom list only needs its pictures. Without them, tiles show their names.
function useSharedList(mediaId: string, list?: SharedList) {
  const images = useQuery(articleImagesQuery(list));
  if (!list || images.isLoading) return undefined;
  const flat = [...list.tiers.flatMap(({ items }) => items), ...list.unranked];
  const addPicture = (item: SharedItem) => ({
    id: flat.indexOf(item) + 1,
    ...item,
    imageUrl: item.article && images.data?.get(item.article),
  });
  const tiers = list.tiers.map((tier) => ({
    ...tier,
    items: tier.items.map(addPicture),
  }));
  const unranked = list.unranked.map(addPicture);
  const ranking: Ranking = {
    ...customBoard(
      list.title,
      // In name order, so a fresh board doesn't give the ranking away.
      [...tiers.flatMap(({ items }) => items), ...unranked].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    ),
    mediaId,
  };
  return { ranking, tiers, unranked: unranked.length, missing: 0 };
}

// Fills a link's IDs in with names and pictures from the provider.
export function useSharedRanking({ mediaId, shared, custom }: ShareLink) {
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

  const list = useSharedList(mediaId, custom);
  if (custom) return list ? { failed: undefined, ...list } : {};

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
