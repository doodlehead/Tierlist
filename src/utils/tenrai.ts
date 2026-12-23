import axios from "axios";
import * as z from "zod/mini";
import type { AnimeSeason } from "./animeSeasons";
import { nonBlank } from "./characterSchema";
import { queuedGet, type IsUrgent } from "./tenraiQueue";

const baseUrl = "https://api.tenrai.org/v1";
type MediaKind = "anime" | "manga";

const images = z.nullish(
  z.object({
    jpg: z.nullish(
      z.object({
        image_url: z.nullish(z.string()),
        large_image_url: z.nullish(z.string()),
      }),
    ),
  }),
);

export function tenraiImage({
  images: sources,
}: {
  images?: z.infer<typeof images>;
}) {
  return sources?.jpg?.image_url?.trim() || undefined;
}

const titleResult = z.object({ mal_id: z.int(), title: nonBlank, images });
const dates = z.nullish(z.object({ from: z.nullish(z.string()) }));
const searchResult = z.extend(titleResult, {
  type: z.nullish(z.string()),
  aired: dates,
  published: dates,
});
const searchResults = z.object({ data: z.array(searchResult) });
const cast = z.object({
  data: z.array(
    z.object({
      character: z.object({ mal_id: z.int(), name: nonBlank, images }),
      favorites: z.nullish(z.number()),
    }),
  ),
});

export async function searchTenrai(
  kind: MediaKind,
  query: string,
  signal: AbortSignal,
) {
  const { data } = await axios.get<unknown>(`${baseUrl}/${kind}`, {
    signal,
    params: { q: query, limit: 10, sfw: true },
  });
  return searchResults.parse(data).data;
}

export async function getTenraiTitle(
  kind: MediaKind,
  id: number,
  signal: AbortSignal,
) {
  // A panel of older saves can ask for many titles at once.
  const { data } = await queuedGet(
    `${baseUrl}/${kind}/${id}`,
    { signal },
    () => false,
  );
  return z.object({ data: titleResult }).parse(data).data;
}

export async function getTenraiCharacters(
  kind: MediaKind,
  id: number,
  signal: AbortSignal,
) {
  const { data } = await axios.get<unknown>(
    `${baseUrl}/${kind}/${id}/characters`,
    { signal },
  );
  return cast.parse(data).data;
}

export type AnimeChart = "rated" | "popular";

const animeResult = z.object({
  mal_id: z.int(),
  title: nonBlank,
  images,
  year: z.nullish(z.int()),
  season: z.nullish(z.string()),
  type: z.nullish(z.string()),
  episodes: z.nullish(z.int()),
  score: z.nullish(z.number()),
  genres: z.nullish(z.array(z.object({ name: z.string() }))),
});
const chartResults = z.object({ data: z.array(animeResult) });

export async function getTopAnime(
  chart: AnimeChart,
  limit: number,
  signal: AbortSignal,
  isUrgent?: IsUrgent,
) {
  const { data } = await queuedGet(
    `${baseUrl}/top/anime`,
    {
      signal,
      params: {
        limit,
        sfw: true,
        filter: chart === "popular" ? "bypopularity" : undefined,
      },
    },
    isUrgent,
  );
  return chartResults.parse(data).data;
}

// Looks up specific titles, since charts change after someone shares one.
export async function getAnimeByIds(
  ids: number[],
  order: "score" | "members",
  signal: AbortSignal,
) {
  const pages: number[][] = [];
  for (let start = 0; start < ids.length; start += 100)
    pages.push(ids.slice(start, start + 100));
  const results = await Promise.all(
    pages.map((page) =>
      queuedGet(`${baseUrl}/anime`, {
        signal,
        params: {
          ids: page.join(),
          limit: 100,
          sfw: true,
          order_by: order,
          sort: "desc",
        },
      }),
    ),
  );
  return results.flatMap(({ data }) => chartResults.parse(data).data);
}

const seasonalResults = z.object({
  data: z.array(animeResult),
  pagination: z.object({
    has_next_page: z.boolean(),
    items: z.object({ total: z.int().check(z.gte(0)) }),
  }),
});

export async function getSeasonPage(
  { year, season, continuing }: AnimeSeason,
  page: number,
  signal: AbortSignal,
  isUrgent?: IsUrgent,
) {
  const { data } = await queuedGet(
    `${baseUrl}/seasons/${year}/${season}`,
    {
      signal,
      params: {
        filter: "tv",
        continuing,
        sfw: true,
        order_by: "members",
        sort: "desc",
        page,
        limit: 100,
      },
    },
    isUrgent,
  );
  return seasonalResults.parse(data);
}
