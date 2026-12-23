import { expect, test } from "@playwright/test";
import { createItemsHandler } from "../server/items";
import { callHandler } from "./handler";

// Runs the serverless handler in Node with fake AI providers.
const realFetch = globalThis.fetch;
const realTimeout = AbortSignal.timeout.bind(AbortSignal);
const realSetTimeout = globalThis.setTimeout;
const realWarn = console.warn;
test.beforeEach(() => {
  // Failed providers are logged, which is expected here.
  console.warn = () => {};
});
test.afterEach(() => {
  globalThis.fetch = realFetch;
  AbortSignal.timeout = realTimeout;
  globalThis.setTimeout = realSetTimeout;
  console.warn = realWarn;
});

const cloudflare = {
  CLOUDFLARE_ACCOUNT_ID: "account",
  CLOUDFLARE_AUTH_TOKEN: "token",
};
const both = { ...cloudflare, AI_GATEWAY_API_KEY: "key" };
const week = "public, s-maxage=604800, stale-while-revalidate=2592000";

// Lists arrive in pieces, which can break anywhere.
const list = (content: string, finish_reason = "stop") => {
  const event = (choice: object) =>
    `data: ${JSON.stringify({ choices: [choice] })}\n\n`;
  const text =
    (content.match(/[^]{1,5}/g) ?? [])
      .map((piece) => event({ delta: { content: piece } }))
      .join("") +
    event({ delta: {}, finish_reason }) +
    "data: [DONE]\n\n";
  return new Response(text);
};
const answer = (content: string) =>
  Response.json({ choices: [{ message: { content } }] });
// The names come first, so the finished list is the last line.
const finalList = (body: string) =>
  JSON.parse(body.split("\n").pop() ?? "") as {
    items: string[];
    kinds?: string[];
  };
const failure = (status: number, headers?: HeadersInit) =>
  new Response(null, { status, headers });

type Reply = (signal: AbortSignal) => Response | Promise<Response>;

// Each list needs two answers: its items and what kind of thing they are.
function mockModel(replies: { items: Reply; kinds: Reply; backup?: Reply }) {
  const requests: string[] = [];
  const categories = new Set<string>();
  globalThis.fetch = async (input, init) => {
    const { messages } = JSON.parse(init?.body as string) as {
      messages: { role: string; content: string }[];
    };
    const wantsItems = messages[0].content.startsWith("You make lists");
    const backup = new URL(input as string).hostname === "ai-gateway.vercel.sh";
    categories.add(messages[1].content);
    requests.push((backup ? "backup " : "") + (wantsItems ? "items" : "kinds"));
    const reply = backup
      ? (replies.backup ?? (() => failure(500)))
      : replies[wantsItems ? "items" : "kinds"];
    return reply(init!.signal!);
  };
  return { requests, categories };
}

const get = (
  query: string,
  env: Record<string, string> = both,
  method?: string,
) => callHandler(createItemsHandler(env), "/api/items" + query, method);

const kinds = () => answer("dog breed, dog");

test("invalid requests never reach the model", async () => {
  const { requests } = mockModel({ items: () => list("Boxer"), kinds });
  for (const query of [
    "",
    "?q=a",
    "?q=%20a%20",
    "?q=!!!",
    "?q=dogs%0Acats",
    "?q=" + "a".repeat(61),
    "?q=dogs&other=1",
    "?category=dogs",
  ])
    expect((await get(query)).status, query).toBe(400);
  expect((await get("?q=dogs", both, "POST")).status).toBe(405);
  expect((await get("?q=dogs", {})).status).toBe(503);
  expect(requests).toEqual([]);
});

test("a list is tidied, described and cached for a week", async () => {
  const { requests, categories } = mockModel({
    items: () =>
      list(`- Boxer\n* Beagle\n\nboxers\n  Collie  \n${"x".repeat(81)}`),
    kinds: () => answer("dog breed, Lassie (dog), dog, 100% good\nignored"),
  });
  const { status, body, headers } = await get("?q=%20dog%20breeds%20");
  expect(status).toBe(200);
  expect(finalList(body)).toEqual({
    items: ["Boxer", "Beagle", "Collie"],
    kinds: ["dog breed", "dog"],
  });
  expect(headers["Vercel-CDN-Cache-Control"]).toBe(week);
  // Browsers must not keep their own copy.
  expect(headers["Cache-Control"]).toBe("no-store");
  expect([...requests].sort()).toEqual(["items", "kinds"]);
  expect([...categories]).toEqual(["dog breeds"]);
});

test("nonsense gets an empty list and ideas get no kinds", async () => {
  mockModel({ items: () => list("NONE"), kinds: () => answer("NONE") });
  const { status, body } = await get("?q=asdfgh");
  expect(status).toBe(200);
  expect(finalList(body)).toEqual({ items: [], kinds: [] });
});

test("runaway lists keep only the best known items", async () => {
  const names = (count: number) =>
    Array.from({ length: count }, (_, i) => `Item ${i}x`);
  const count = async (content: string, reason?: string) => {
    mockModel({ items: () => list(content, reason), kinds });
    return finalList((await get("?q=things")).body).items.length;
  };
  expect(await count(names(120).join("\n"))).toBe(120);
  expect(await count(names(121).join("\n"))).toBe(40);
  // The model ran out of room, so its last names can't be trusted.
  expect(await count(names(60).join("\n"), "length")).toBe(40);
  // It started repeating itself after 50.
  expect(await count([...names(50), ...names(60)].join("\n"))).toBe(50);
});

test("the backup makes the list when the first provider fails", async () => {
  const backup = () => list("Boxer");
  for (const items of [
    () => failure(500),
    () => failure(429),
    () => list(""),
    () => Response.json({ unexpected: true }),
  ]) {
    const { requests } = mockModel({ items, kinds, backup });
    const { status, body } = await get("?q=dogs");
    expect(status).toBe(200);
    expect(finalList(body)).toMatchObject({ items: ["Boxer"] });
    expect([...requests].sort()).toEqual(["backup items", "items", "kinds"]);
  }
});

test("a request that hangs is given up on", async () => {
  // Same limits, a hundred times faster.
  AbortSignal.timeout = (delay) => realTimeout(delay / 100);
  globalThis.setTimeout = ((run: () => void, delay: number) =>
    realSetTimeout(run, delay / 100)) as typeof setTimeout;
  const hang: Reply = (signal) =>
    new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason as Error)),
    );
  let asked = 0;
  const { requests } = mockModel({
    items: hang,
    kinds: (signal) => (++asked === 1 ? hang(signal) : kinds()),
    backup: () => list("Boxer"),
  });
  const { status, body } = await get("?q=dogs");
  expect(status).toBe(200);
  expect(finalList(body)).toEqual({
    items: ["Boxer"],
    kinds: ["dog breed", "dog"],
  });
  expect(requests.filter((request) => request === "kinds")).toHaveLength(2);
});

test("a list without kinds still works but is soon replaced", async () => {
  for (const [status, attempts] of [
    [500, 2],
    // Asking again would only use up more of the limit.
    [429, 1],
  ]) {
    const { requests } = mockModel({
      items: () => list("Boxer"),
      kinds: () => failure(status),
    });
    const { body, headers } = await get("?q=dogs");
    expect(finalList(body)).toEqual({ items: ["Boxer"] });
    expect(headers["Vercel-CDN-Cache-Control"]).toBe("public, s-maxage=60");
    // The backup's small limit is kept for lists.
    expect([...requests].sort()).toEqual([
      "items",
      ...Array<string>(attempts).fill("kinds"),
    ]);
  }
});

test("failures are reported and never cached", async () => {
  mockModel({
    items: () => failure(429, { "Retry-After": "30" }),
    kinds,
  });
  const limited = await get("?q=dogs", cloudflare);
  expect(limited.status).toBe(429);
  expect(limited.headers["Retry-After"]).toBe("30");
  const broken = await get("?q=dogs");
  expect(broken.status).toBe(502);
  for (const { headers } of [limited, broken])
    expect(headers).not.toHaveProperty("Vercel-CDN-Cache-Control");
});
