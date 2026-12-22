import axios, { type AxiosRequestConfig } from "axios";
import * as z from "zod/mini";
import { nonBlank } from "./characterSchema";

const baseUrl = "https://api.tenrai.org/v1";
type MediaKind = "anime" | "manga";

// Tenrai allows 4 requests a second and 120 a minute. Stay under both, since
// searches and casts skip this queue. Background requests get a smaller share so
// that opening a view never waits on them.
const limits = {
  urgent: { perSecond: 4, perMinute: 100 },
  background: { perSecond: 2, perMinute: 60 },
};
type IsUrgent = () => boolean;

interface QueuedRequest {
  isUrgent: IsUrgent;
  run: () => void;
}

const requestQueue: QueuedRequest[] = [];
let starts: number[] = [];
let pausedUntil = 0;
let drainTimer: ReturnType<typeof setTimeout> | undefined;

function drainQueue() {
  clearTimeout(drainTimer);
  while (requestQueue.length) {
    const now = Date.now();
    starts = starts.filter((time) => time > now - 60_000);
    const urgent = requestQueue.findIndex((item) => item.isUrgent());
    const { perSecond, perMinute } =
      limits[urgent >= 0 ? "urgent" : "background"];
    // Look back to the request that has to leave each window before another fits.
    // The extra 100ms absorbs network jitter.
    const next = Math.max(
      pausedUntil,
      (starts[starts.length - perSecond] ?? 0) + 1100,
      (starts[starts.length - perMinute] ?? 0) + 60_000
    );
    if (next > now) {
      // Check again soon, because a waiting request can become urgent.
      drainTimer = setTimeout(drainQueue, Math.min(next - now, 100));
      return;
    }
    starts.push(now);
    requestQueue.splice(Math.max(urgent, 0), 1)[0].run();
  }
}

function collectionRequest(
  url: string,
  config: AxiosRequestConfig & { signal: AbortSignal },
  isUrgent: IsUrgent = () => true
) {
  return new Promise<Awaited<ReturnType<typeof axios.get<unknown>>>>(
    (resolve, reject) => {
      if (config.signal.aborted) {
        reject(config.signal.reason);
        return;
      }
      const onAbort = () => {
        requestQueue.splice(requestQueue.indexOf(entry), 1);
        reject(config.signal.reason);
      };
      const entry: QueuedRequest = {
        isUrgent,
        run: () => {
          // Axios handles the signal from here.
          config.signal.removeEventListener("abort", onAbort);
          axios.get<unknown>(url, config).then(resolve, (error) => {
            if (axios.isAxiosError(error)) {
              const retry = Number(error.response?.headers["retry-after"]);
              if (retry > 0) pausedUntil = Date.now() + retry * 1000;
            }
            reject(error);
          });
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
    () => false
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
  signal: AbortSignal,
  isUrgent?: IsUrgent
) {
  const { data } = await collectionRequest(
    `${baseUrl}/top/anime`,
    {
      signal,
      params: {
        limit,
        sfw: true,
        filter: chart === "popular" ? "bypopularity" : undefined,
      },
    },
    isUrgent
  );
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
  isUrgent?: IsUrgent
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
    isUrgent
  );
  return seasonalResults.parse(data);
}
