import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";

// Tenrai allows 4 requests a second and 120 a minute. Stay under both, since
// searches and casts skip this queue. Background requests get a smaller share so
// that opening a view never waits on them.
const limits = {
  urgent: { perSecond: 4, perMinute: 100 },
  background: { perSecond: 2, perMinute: 60 },
};
export type IsUrgent = () => boolean;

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
      (starts[starts.length - perMinute] ?? 0) + 60_000,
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

export function queuedGet(
  url: string,
  config: AxiosRequestConfig & { signal: AbortSignal },
  isUrgent: IsUrgent = () => true,
) {
  return new Promise<AxiosResponse<unknown>>((resolve, reject) => {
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
  });
}
