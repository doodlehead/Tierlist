import { expect, type Page } from "@playwright/test";
import {
  assign,
  button,
  openBoard,
  openList,
  photo,
  readStorage,
  test,
  tier,
  tile,
} from "./fixtures";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const share = async (page: Page) => {
  await button(page, "Share").click();
  await expect(page.getByText(/^Link copied/)).toBeVisible();
  const url = new URL(
    await page.evaluate(() => navigator.clipboard.readText()),
  );
  return url.pathname + url.search;
};
// Shared rankings show tiers as plain sections, without any controls.
const shared = (page: Page, name: string) =>
  page.getByRole("region", { name: "Tier " + name, exact: true });

// Links last forever. If one of these changes, old links stop working.
const showLink =
  "/tv/42?r=AQcBU_9_fwEBAUH_v38AAUL_334AAUP9_38AAUS__34AAUV-_34AAUZ-__8AAA";
const listLink =
  "/list?r=AgpEb2cgYnJlZWRzAQlkb2cgYnJlZWQHAVP_f38CBUJveGVyAwVIdXNreQABQf-_fwABQv_ffgIGQmVhZ2xlAQZMYXNzaWUCDENvbGxpZSAoZG9nKQFD_f9_AAFEv_9-AAFFfv9-AAFGfv__AAEJRGFjaHNodW5kAA";

test("a shared show opens as a ranking that others can start from", async ({
  page,
}) => {
  await openBoard(page);
  await assign(page, "Alice", "S");
  const link = await share(page);
  expect(link).toBe(showLink);
  // Someone else opens it.
  await page.evaluate(() => localStorage.clear());
  await page.goto("about:blank");
  await page.goto(link);
  await expect(page.getByText("A shared ranking · 1 not ranked")).toBeVisible();
  await expect(shared(page, "S").getByRole("listitem")).toHaveText(["Alice"]);
  await button(page, "Make your own").click();
  await expect(page.locator("#unranked").getByRole("img")).toHaveCount(2);
  await expect(tier(page, "S").getByRole("img")).toHaveCount(0);
});

test("a shared list brings its own items, names and pictures", async ({
  page,
}) => {
  await openList(page, "dog breeds");
  await assign(page, "Boxer", "S");
  await assign(page, "Husky", "S");
  await assign(page, "Beagle", "B");
  // Its picture still comes from the original article.
  await tile(page, "Collie").click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await page.getByLabel("Item name").fill("Lassie");
  await button(page, "Rename").click();
  await assign(page, "Lassie", "B");
  const link = await share(page);
  expect(link).toBe(listLink);

  await page.evaluate(() => localStorage.clear());
  await page.goto("about:blank");
  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "Dog breeds", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("A shared ranking · 1 not ranked")).toBeVisible();
  const row = (name: string) => shared(page, name).getByRole("listitem");
  await expect(row("S")).toHaveText(["Boxer", "Husky"]);
  await expect(row("B")).toHaveText(["Beagle", "Lassie"]);
  const pictures = (name: string) =>
    row(name)
      .locator("img")
      .evaluateAll((images) =>
        images.map((image) => image.getAttribute("src")),
      );
  expect(await pictures("S")).toEqual([photo("Boxer (dog breed)")]);
  expect(await pictures("B")).toEqual([photo("Beagle"), photo("Collie (dog)")]);

  await button(page, "Make your own").click();
  await expect(page.locator("#unranked").getByRole("button")).toHaveText([
    "Beagle",
    "Boxer",
    "Dachshund",
    "Husky",
    "Lassie",
  ]);
  await expect(button(page, "Add item")).toBeVisible();
});

test("a shared list still shows its names without Wikipedia", async ({
  page,
}) => {
  await page.route("https://en.wikipedia.org/**", (route) => route.abort());
  await page.goto(listLink);
  await expect(shared(page, "S").getByRole("listitem")).toHaveText([
    "Boxer",
    "Husky",
  ]);
  await expect(shared(page, "S").locator("img")).toHaveCount(0);
});

test("opening a shared ranking leaves your own save alone", async ({
  page,
}) => {
  await openList(page, "dog breeds");
  await assign(page, "Dachshund", "A");
  await button(page, "Save").click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  const save = await readStorage(page, "custom-dog breeds");
  await page.goto(listLink);
  await button(page, "Make your own").click();
  await expect(page.getByText("You have a saved ranking")).toBeVisible();
  expect(await readStorage(page, "custom-dog breeds")).toBe(save);
  await button(page, "Resume").click();
  await expect(tier(page, "A").getByText("Dachshund")).toBeVisible();
});

test("a shared anime chart lists only its own titles", async ({ page }) => {
  await button(page, "Anime titles").click();
  await button(page, "Highest rated").click();
  await button(page, "Start ranking").click();
  await assign(page, "Rated 2", "S");
  const link = await share(page);
  expect(link).toMatch(/^\/collection\/anime-chart-rated-25\?r=/);
  await page.goto("about:blank");
  await page.goto(link);
  await expect(
    page.getByText("A shared ranking · 24 not ranked"),
  ).toBeVisible();
  await expect(shared(page, "S").getByRole("listitem")).toHaveText(["Rated 2"]);
});

test("damaged links explain themselves", async ({ page }) => {
  for (const link of [
    showLink.slice(0, -4),
    listLink.slice(0, -4),
    // The same character twice.
    "/tv/42?r=AQEBU_9_fwIBAQA",
    "/list?r=nonsense",
    "/list?r=",
  ]) {
    await page.goto(link);
    await expect(
      page.getByText(/^This link is incomplete or damaged/),
      link,
    ).toBeVisible();
  }
});

test("the link can be copied by hand when the browser refuses", async ({
  page,
}) => {
  await openBoard(page);
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("Refused"));
  });
  await button(page, "Share").click();
  // With nothing ranked, this is the show's own address.
  await expect(page.getByLabel("Link to this ranking")).toHaveValue(
    /\/tv\/42$/,
  );
});
