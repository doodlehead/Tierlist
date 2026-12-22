import axios from "axios";
import * as z from "zod/mini";
import { nonBlank } from "./characterSchema";

const baseUrl = "https://api.tvmaze.com";

const image = z.nullish(z.object({ medium: z.nullish(z.string()) }));
const entity = z.object({ id: z.int(), name: nonBlank, image });
const channel = z.nullish(z.object({ name: z.nullish(z.string()) }));
const show = z.extend(entity, {
  premiered: z.nullish(z.string()),
  network: channel,
  webChannel: channel,
});
const searchResults = z.array(z.object({ show }));
const cast = z.array(
  z.object({
    character: entity,
    person: z.nullish(z.object({ name: z.nullish(z.string()), image })),
  }),
);

export function tvMazeImage(source?: { image?: z.infer<typeof image> } | null) {
  return source?.image?.medium?.trim() || undefined;
}

export async function searchShow(query: string, signal: AbortSignal) {
  const { data } = await axios.get<unknown>(`${baseUrl}/search/shows`, {
    params: { q: query },
    signal,
  });
  return searchResults.parse(data);
}

export async function getShow(showId: number, signal: AbortSignal) {
  const { data } = await axios.get<unknown>(`${baseUrl}/shows/${showId}`, {
    signal,
  });
  return entity.parse(data);
}

export async function getShowCharacters(showId: number, signal: AbortSignal) {
  const { data } = await axios.get<unknown>(`${baseUrl}/shows/${showId}/cast`, {
    signal,
  });
  return cast.parse(data);
}
