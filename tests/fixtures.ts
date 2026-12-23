import { readFileSync } from "node:fs";
import { expect, test as base, type Page } from "@playwright/test";

const png = readFileSync("public/favicon-32x32.png");
export const image = "data:image/png;base64," + png.toString("base64");
export const cast = ["Alice", "Bob"].map((name, i) => ({
  id: i + 1,
  name,
  imageUrl: image,
}));

const anime = (name: string, count: number, from = 1) =>
  Array.from({ length: count }, (_, i) => ({
    mal_id: from + i,
    title: `${name} ${from + i}`,
    images: { jpg: { image_url: image } },
    type: "TV",
    episodes: 12,
    score: 8.5,
  }));

// Categories the item list route knows, and what Wikipedia has on their items.
export const lists: Record<string, { items: string[]; kinds?: string[] }> = {
  "dog breeds": {
    items: ["Boxer", "Beagle", "Collie", "Husky", "Dachshund"],
    kinds: ["dog breed", "dog"],
  },
  "airport annoyances": {
    items: ["Fees", "Crying babies", "Turbulence"],
    kinds: [],
  },
  // The server sometimes finds no words for things that do have articles.
  "pixar characters": { items: ["WALL-E", "Dory", "Boo"], kinds: [] },
};
const articles = [
  "Boxer",
  "Boxer (dog breed)",
  "Beagle",
  "Collie (dog)",
  "Husky",
  "Fees",
  "WALL-E",
  "Dory",
  "Poodle (dog breed)",
];
export const photo = (article: string) =>
  `https://upload.wikimedia.org/${encodeURIComponent(article)}.jpg`;

function wikipedia(titles: string[]) {
  // Husky could be several dogs, so its title leads to a list of them.
  const ambiguous = "Husky (disambiguation)";
  const redirects = titles
    .filter((title) => title === "Husky (dog breed)")
    .map((from) => ({ from, to: ambiguous }));
  const pages = titles.map((title) =>
    title === "Husky (dog breed)"
      ? { title: ambiguous, pageprops: { disambiguation: "" } }
      : articles.includes(title)
        ? { title, thumbnail: { source: photo(title) + "?utm_source=api" } }
        : { title, missing: true },
  );
  return { query: { redirects, pages } };
}

// Intercept HTTP at the browser boundary so the real API clients and mapping
// code still run. Unexpected external requests never reach the network.
export const test = base.extend({
  page: async ({ page, baseURL }, runTest) => {
    const crashes: string[] = [];
    page.on("pageerror", (error) => crashes.push(String(error)));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/igdb") {
        const params = url.searchParams;
        if (params.get("q") === "Orbit")
          return route.fulfill({ json: [{ id: 42, name: "Orbit games" }] });
        if (params.get("game") === "42")
          return route.fulfill({ json: [{ id: 1, name: "Rae" }] });
        return route.abort();
      }
      if (url.pathname === "/api/items") {
        const list = lists[url.searchParams.get("q") ?? ""];
        return list ? route.fulfill({ json: list }) : route.abort();
      }
      if (url.origin === baseURL) return route.continue();
      if (route.request().resourceType() === "image")
        return route.fulfill({ contentType: "image/png", body: png });
      if (url.hostname === "fonts.googleapis.com") {
        return route.fulfill({ contentType: "text/css", body: "" });
      }
      if (url.hostname === "en.wikipedia.org") {
        const titles = url.searchParams.get("titles") ?? "";
        return route.fulfill({ json: wikipedia(titles.split("|")) });
      }
      const query = url.searchParams.get("q");
      if (url.hostname === "api.tvmaze.com") {
        if (url.pathname === "/search/shows" && query === "Orbit") {
          return route.fulfill({
            json: [
              { show: { id: 42, name: "Orbit", image: { medium: image } } },
            ],
          });
        }
        if (url.pathname === "/search/shows")
          return route.fulfill({ json: [] });
        if (url.pathname === "/shows/42")
          return route.fulfill({
            json: { id: 42, name: "Orbit", image: { medium: image } },
          });
        // 2993 is Stranger Things, the first suggested title.
        if (/^\/shows\/(42|2993)\/cast$/.test(url.pathname)) {
          // Two actors play Alice. The board should only show her once.
          return route.fulfill({
            json: [...cast, cast[0]].map(({ id, name }, i) => ({
              character: { id, name, image: { medium: image } },
              person: { name: "Actor " + i },
            })),
          });
        }
      }
      if (url.hostname === "api.tenrai.org") {
        const images = { jpg: { image_url: image } };
        if (url.pathname === "/v1/top/anime") {
          const popular = url.searchParams.get("filter") === "bypopularity";
          return route.fulfill({
            json: { data: anime(popular ? "Popular" : "Rated", 100) },
          });
        }
        // Shared charts ask for their titles by ID.
        const ids = url.searchParams.get("ids")?.split(",").map(Number);
        if (url.pathname === "/v1/anime" && ids)
          return route.fulfill({
            json: { data: ids.flatMap((id) => anime("Rated", 1, id)) },
          });
        const season = /^\/v1\/seasons\/\d+\/(\w+)$/.exec(url.pathname)?.[1];
        if (season) {
          // Only fall needs a second page. The others are shorter than Top 50.
          const second = url.searchParams.get("page") === "2";
          const total = season === "fall" ? 120 : 30;
          return route.fulfill({
            json: {
              data: second
                ? anime(season, 20, 101)
                : anime(season, Math.min(total, 100)),
              pagination: {
                has_next_page: total > 100 && !second,
                items: { total },
              },
            },
          });
        }
        for (const kind of ["anime", "manga"]) {
          const path = "/v1/" + kind;
          if (url.pathname === path && query === "Orbit") {
            return route.fulfill({
              json: { data: [{ mal_id: 42, title: "Orbit " + kind, images }] },
            });
          }
          if (url.pathname === path + "/42/characters") {
            return route.fulfill({
              json: {
                data: [{ character: { mal_id: 1, name: "Rae", images } }],
              },
            });
          }
        }
      }
      return route.abort();
    });
    await page.goto("/");
    await runTest(page);
    expect(crashes, "uncaught errors in the page").toEqual([]);
  },
});

export async function openBoard(
  page: Page,
  kind: "TV show" | "Anime" | "Manga" | "Games" = "TV show",
) {
  if (kind !== "TV show") {
    await page.getByRole("button", { name: kind, exact: true }).click();
  }
  const search = page.getByPlaceholder("Search");
  await search.fill("Orbit");
  await search.press("Enter");
  const title = kind === "TV show" ? "Orbit" : "Orbit " + kind.toLowerCase();
  await page.getByText(title, { exact: true }).click();
  await page.getByRole("button", { name: "Add tier" }).waitFor();
  // Raw mouse and touch input can't reach the board while it is still opening.
  await page.waitForFunction(() => !document.activeViewTransition);
}

export async function openList(page: Page, category: string) {
  await button(page, "Anything").click();
  await page.getByLabel("Category to rank").fill(category);
  await button(page, "Make list").click();
  await button(page, "Add tier").waitFor();
  await page.waitForFunction(() => !document.activeViewTransition);
}

// Works for tiles with and without a picture.
export const tile = (page: Page, name: string) =>
  button(page, "Quick assign " + name);

export async function assign(page: Page, name: string, tierName: string) {
  await tile(page, name).click();
  await page
    .getByRole("menuitemradio", { name: tierName, exact: true })
    .click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  // Focus moves on in the next frame. A test can press a key before that.
  await page.evaluate(() => new Promise(requestAnimationFrame));
}

export const tier = (page: Page, name: string) =>
  page.getByRole("group", { name: "Tier " + name, exact: true });
export const handle = (page: Page, name: string) =>
  tier(page, name).getByRole("button", { name: /Rename tier/ });
export const labels = (page: Page) =>
  page.getByRole("button", { name: /^Rename tier / });
export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

export const readStorage = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

// The app reads saves on load, so reload once they are in place.
export async function seedStorage(page: Page, saves: Record<string, unknown>) {
  await page.evaluate((saves) => {
    for (const [key, value] of Object.entries(saves))
      localStorage.setItem(
        key,
        typeof value === "string" ? value : JSON.stringify(value),
      );
  }, saves);
  await page.reload();
}
