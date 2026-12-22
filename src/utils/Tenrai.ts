import axios, { type AxiosRequestConfig } from "axios";
import * as z from "zod/mini";
import { nonBlank } from "./characterSchema";

const baseUrl = "https://api.tenrai.org/v1";
type MediaKind = "anime" | "manga";

// Chart previews and seasonal pages share Tenrai's request budget. Active UI
// requests run ahead of background prefetches, and aborted waits exit right away.
export type RequestPriority = "high" | "low";

interface QueuedRequest {
  priority: RequestPriority;
  run: () => void;
}

const requestQueue: QueuedRequest[] = [];
let draining = false;
let nextRequest = 0;

function drainQueue() {
  if (draining || !requestQueue.length) return;
  draining = true;
  const index = requestQueue.findIndex((item) => item.priority === "high");
  const entry = requestQueue.splice(index >= 0 ? index : 0, 1)[0];
  entry.run();
}

function waitUntil(time: number, signal: AbortSignal) {
  const wait = time - Date.now();
  if (wait <= 0) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, wait);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function collectionRequest(
  url: string,
  config: AxiosRequestConfig & { signal: AbortSignal },
  priority: RequestPriority = "high"
) {
  return new Promise<Awaited<ReturnType<typeof axios.get<unknown>>>>(
    (resolve, reject) => {
      if (config.signal.aborted) {
        reject(config.signal.reason);
        return;
      }
      const onAbort = () => {
        const index = requestQueue.indexOf(entry);
        if (index !== -1) {
          requestQueue.splice(index, 1);
          reject(config.signal.reason);
        }
      };
      const entry: QueuedRequest = {
        priority,
        run: () => {
          config.signal.removeEventListener("abort", onAbort);
          void (async () => {
            try {
              config.signal.throwIfAborted();
              await waitUntil(nextRequest, config.signal);
              config.signal.throwIfAborted();
              nextRequest = Date.now() + 500;
              resolve(await axios.get<unknown>(url, config));
            } catch (error) {
              if (axios.isAxiosError(error)) {
                const retry = Number(error.response?.headers["retry-after"]);
                if (retry > 0) nextRequest = Date.now() + retry * 1000;
              }
              reject(error);
            } finally {
              draining = false;
              drainQueue();
            }
          })();
        },
      };
      requestQueue.push(entry);
      config.signal.addEventListener("abort", onAbort, { once: true });
      drainQueue();
    }
  );
}

const images = z.nullish(
  z.object({
    jpg: z.nullish(z.object({ image_url: z.nullish(z.string()) })),
  })
);
const titleResult = z.object({ mal_id: z.int(), title: nonBlank, images });
const searchResults = z.object({ data: z.array(titleResult) });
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

export async function getTenraiTitle(
  kind: MediaKind,
  id: number,
  signal: AbortSignal
) {
  // A panel of older saves can ask for many titles at once.
  const { data } = await collectionRequest(
    `${baseUrl}/${kind}/${id}`,
    { signal },
    "low"
  );
  return z.object({ data: titleResult }).parse(data).data;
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
  signal: AbortSignal
) {
  const { data } = await collectionRequest(`${baseUrl}/top/anime`, {
    signal,
    params: {
      limit,
      sfw: true,
      filter: chart === "popular" ? "bypopularity" : undefined,
    },
  });
  return chartResults.parse(data).data;
}

export const seasons = ["winter", "spring", "summer", "fall"] as const;

export interface AnimeSeason {
  year: number;
  season: (typeof seasons)[number];
  continuing: boolean;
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
  priority: RequestPriority = "high"
) {
  const { data } = await collectionRequest(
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
    priority
  );
  return seasonalResults.parse(data);
}
