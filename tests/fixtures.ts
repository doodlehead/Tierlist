import { readFileSync } from "node:fs";
import { test as base, type Page } from "@playwright/test";

const image =
  "data:image/png;base64," + readFileSync("public/favicon-32x32.png", "base64");
export const cast = ["Alice", "Bob"].map((name, i) => ({
  id: i + 1,
  name,
  imageUrl: image,
}));

// Intercept HTTP at the browser boundary so the real API clients and mapping
// code still run. Unexpected external requests never reach the network.
export const test = base.extend({
  page: async ({ page, baseURL }, runTest) => {
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL) return route.continue();
      if (url.hostname === "fonts.googleapis.com") {
        return route.fulfill({ contentType: "text/css", body: "" });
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
        if (url.pathname === "/shows/42/cast") {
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
  },
});

export async function openBoard(
  page: Page,
  kind: "TV show" | "Anime" | "Manga" = "TV show"
) {
  if (kind !== "TV show") {
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: kind }).click();
  }
  const search = page.getByPlaceholder("Search");
  await search.fill("Orbit");
  await search.press("Enter");
  const title = kind === "TV show" ? "Orbit" : "Orbit " + kind.toLowerCase();
  await page.getByText(title, { exact: true }).click();
  await page.getByRole("button", { name: "Add tier" }).waitFor();
}
