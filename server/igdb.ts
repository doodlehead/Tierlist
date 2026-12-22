import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";

const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});

class RateLimitError extends Error {}

const isId = (value: string | null) => !!value && /^[1-9]\d{0,8}$/.test(value);

function parseQuery(params: URLSearchParams) {
  if (params.size !== 1) return;
  const gameId = params.get("game");
  if (isId(gameId)) {
    return {
      endpoint: "characters",
      query: `fields name,mug_shot.image_id; where games = (${gameId}); sort id asc;`,
    };
  }

  const titleId = params.get("title");
  if (isId(titleId)) {
    return {
      endpoint: "games",
      query: `fields name,cover.image_id; where id = (${titleId});`,
    };
  }

  // Only accept search text that cannot break out of the quoted IGDB string.
  const term = params.get("q")?.trim();
  if (
    term &&
    term.length >= 3 &&
    term.length <= 120 &&
    !/["\\\p{Cc}]/u.test(term)
  ) {
    return {
      endpoint: "games",
      query: `fields name,cover.image_id,first_release_date; search "${term}";`,
    };
  }
}

export function createIgdbHandler(clientId = "", secret = "") {
  let token: Promise<{ value: string; expires: number }> | undefined;
  let starts: number[] = [];
  let active = 0;

  async function authenticate() {
    const response = await fetch("https://id.twitch.tv/oauth2/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: secret,
        grant_type: "client_credentials",
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Authentication failed");
    const data = tokenSchema.parse(await response.json());
    return {
      value: data.access_token,
      expires: Date.now() + data.expires_in * 1000 - 60000,
    };
  }

  async function request(
    endpoint: string,
    body: string,
    retry = true,
  ): Promise<unknown[]> {
    // Share an in-flight token request across concurrent calls on this instance.
    token ??= authenticate().catch((error) => {
      token = undefined;
      throw error;
    });
    const current = token;
    const auth = await current;
    if (auth.expires <= Date.now() && retry) {
      if (token === current) token = undefined;
      return request(endpoint, body, false);
    }

    // Apply IGDB’s request limits per warm instance. Other instances may still trigger a 429.
    const now = Date.now();
    starts = starts.filter((time) => time > now - 1000);
    if (starts.length >= 4 || active >= 8) throw new RateLimitError();
    starts.push(now);
    active++;
    try {
      const response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
        method: "POST",
        headers: {
          "Client-ID": clientId,
          Authorization: `Bearer ${auth.value}`,
        },
        body,
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 401 && retry) {
        if (token === current) token = undefined;
        return request(endpoint, body, false);
      }
      if (response.status === 429) throw new RateLimitError();
      if (!response.ok) throw new Error("IGDB request failed");
      return z.array(z.unknown()).parse(await response.json());
    } finally {
      active--;
    }
  }

  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return res.writeHead(405).end();
    }
    const input = parseQuery(
      new URL(`http://localhost/${req.url}`).searchParams,
    );
    if (!input) return res.writeHead(400).end();
    if (!clientId || !secret) return res.writeHead(503).end();

    try {
      const { endpoint, query } = input;
      const limit = endpoint === "characters" ? 500 : 12;
      const items: unknown[] = [];
      // IGDB caps each page at 500. Keep the ordering stable across pages.
      let page: unknown[];
      do {
        page = await request(
          endpoint,
          `${query} limit ${limit}; offset ${items.length};`,
        );
        items.push(...page);
      } while (endpoint === "characters" && page.length >= limit);
      res.setHeader(
        "Vercel-CDN-Cache-Control",
        "public, s-maxage=3600, stale-while-revalidate=86400",
      );
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(items));
    } catch (error) {
      if (error instanceof RateLimitError) {
        res.setHeader("Retry-After", "1");
        return res.writeHead(429).end();
      }
      res.writeHead(502).end();
    }
  };
}
