import axios from "axios";
import * as z from "zod/mini";
import { nonBlank } from "./characterSchema";

const baseUrl = "https://api.tenrai.org/v1";
type MediaKind = "anime" | "manga";

const images = z.nullish(
  z.object({
    jpg: z.nullish(z.object({ image_url: z.nullish(z.string()) })),
  })
);
const searchResults = z.object({
  data: z.array(z.object({ mal_id: z.int(), title: nonBlank, images })),
});
const cast = z.object({
  data: z.array(
    z.object({
      character: z.object({ mal_id: z.int(), name: nonBlank, images }),
    })
  ),
});

export async function searchTenrai(
  kind: MediaKind,
  query: string,
  signal: AbortSignal
) {
  const { data } = await axios.get<unknown>(`${baseUrl}/${kind}`, {
    signal,
    params: { q: query, limit: 10, sfw: true },
  });
  return searchResults.parse(data).data;
}

export async function getTenraiCharacters(
  kind: MediaKind,
  id: number,
  signal: AbortSignal
) {
  const { data } = await axios.get<unknown>(
    `${baseUrl}/${kind}/${id}/characters`,
    { signal }
  );
  return cast.parse(data).data;
}

export type AnimeChart = "rated" | "popular";

export async function getTopAnime(
  chart: AnimeChart,
  limit: number,
  signal: AbortSignal
) {
  const { data } = await axios.get<unknown>(`${baseUrl}/top/anime`, {
    signal,
    params: {
      limit,
      sfw: true,
      filter: chart === "popular" ? "bypopularity" : undefined,
    },
  });
  return searchResults.parse(data).data;
}
