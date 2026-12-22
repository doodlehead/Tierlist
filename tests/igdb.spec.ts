import { expect, test } from "@playwright/test";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createIgdbHandler } from "../server/igdb";

// Runs the serverless handler in Node with a fake upstream. No browser needed.
const realFetch = globalThis.fetch;
test.afterEach(() => {
  globalThis.fetch = realFetch;
});

function mockUpstream(reply: (body: string, call: number) => Response) {
  const queries: string[] = [];
  let tokens = 0;
  globalThis.fetch = async (input, init) => {
    if (String(input).startsWith("https://id.twitch.tv/")) {
      tokens++;
      return Response.json({
        access_token: "token" + tokens,
        expires_in: 3600,
      });
    }
    const { pathname } = new URL(String(input));
    queries.push(`${pathname} ${init?.body}`);
    return reply(String(init?.body), queries.length);
  };
  return { queries, tokens: () => tokens };
}

async function call(
  handler: ReturnType<typeof createIgdbHandler>,
  query: string,
  method = "GET",
) {
  const result = {
    status: 200,
    body: "",
    headers: {} as Record<string, unknown>,
  };
  const res = {
    setHeader: (name: string, value: unknown) => {
      result.headers[name] = value;
    },
    writeHead(status: number) {
      result.status = status;
      return this;
    },
    end: (body = "") => {
      result.body = body;
    },
  };
  await handler(
    { method, url: "/api/igdb" + query } as IncomingMessage,
    res as unknown as ServerResponse,
  );
  return result;
}

test("invalid requests never reach IGDB", async () => {
  const upstream = mockUpstream(() => Response.json([]));
  const handler = createIgdbHandler("id", "secret");
  for (const query of [
    "",
    "?q=ab",
    "?q=" + "a".repeat(121),
    "?q=" + encodeURIComponent('orbit"; where id = 1;'),
    "?q=" + encodeURIComponent("orbit\\"),
    "?game=0",
    "?game=1;2",
    "?title=abc",
    "?q=orbit&game=1",
  ])
    expect((await call(handler, query)).status, query).toBe(400);
  expect((await call(handler, "?q=orbit", "POST")).status).toBe(405);
  expect((await call(createIgdbHandler(), "?q=orbit")).status).toBe(503);
  expect(upstream.queries).toEqual([]);
  expect(upstream.tokens()).toBe(0);
});

test("searches and title lookups share one token", async () => {
  const games = [{ id: 42, name: "Orbit" }];
  const upstream = mockUpstream(() => Response.json(games));
  const handler = createIgdbHandler("id", "secret");
  const search = await call(handler, "?q=orbit");
  expect(JSON.parse(search.body)).toEqual(games);
  expect(search.headers["Vercel-CDN-Cache-Control"]).toContain("s-maxage");
  await call(handler, "?title=42");
  expect(upstream.queries).toEqual([
    expect.stringMatching(/^\/v4\/games .*search "orbit";/),
    expect.stringMatching(/^\/v4\/games .*where id = \(42\);/),
  ]);
  expect(upstream.tokens()).toBe(1);
});

test("large casts are read page by page", async () => {
  const upstream = mockUpstream((_, call) =>
    Response.json(
      Array.from({ length: call === 1 ? 500 : 3 }, (_, id) => ({ id })),
    ),
  );
  const { body } = await call(createIgdbHandler("id", "secret"), "?game=42");
  expect(JSON.parse(body)).toHaveLength(503);
  expect(upstream.queries[0]).toContain("offset 0;");
  expect(upstream.queries[1]).toContain("offset 500;");
});

test("an expired token is refreshed once and upstream failures are reported", async () => {
  const upstream = mockUpstream((_, call) =>
    call === 1
      ? new Response(null, { status: 401 })
      : call === 2
        ? Response.json([])
        : new Response(null, { status: call === 3 ? 429 : 500 }),
  );
  const handler = createIgdbHandler("id", "secret");
  expect((await call(handler, "?q=orbit")).status).toBe(200);
  expect(upstream.tokens()).toBe(2);
  const limited = await call(handler, "?q=orbit");
  expect(limited.status).toBe(429);
  expect(limited.headers["Retry-After"]).toBe("1");
  expect((await call(handler, "?q=orbit")).status).toBe(502);
});
