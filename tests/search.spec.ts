import { expect, type Page } from "@playwright/test";
import { button, openBoard, test } from "./fixtures";

const search = async (page: Page, term: string) => {
  await page.getByLabel("Search titles").fill(term);
  await button(page, "Search").click();
};

test("a suggested title opens directly and Back returns to it", async ({
  page,
}) => {
  await button(page, "Stranger Things").click();
  await expect(
    page.getByRole("heading", { name: "Stranger Things", level: 1 }),
  ).toBeFocused();
  await expect(page.locator("#unranked").getByRole("img")).toHaveCount(2);
  await button(page, "Back to search").click();
  await expect(button(page, "Stranger Things")).toBeFocused();
});

test("a title has its own address and works with the browser's Back button", async ({
  page,
}) => {
  await page.goto("/tv/42");
  await expect(
    page.getByRole("heading", { name: "Orbit", level: 1 }),
  ).toBeVisible();
  await button(page, "Back to search").click();
  await expect(page).toHaveURL("/");
  await openBoard(page);
  await expect(page).toHaveURL("/tv/42");
  await page.goBack();
  await expect(page.getByRole("button", { name: "Orbit" })).toBeFocused();
  await expect(page).toHaveURL("/");
  await page.goForward();
  await expect(page.locator("#unranked").getByAltText("Alice")).toBeVisible();
});

test("search validates input and reports no matches", async ({ page }) => {
  const field = page.getByLabel("Search titles");
  await search(page, "  a ");
  await expect(page.getByRole("alert")).toContainText("at least two");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await search(page, "Nothing here");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/^No matches/)).toBeVisible();
  await button(page, "Suggestions").click();
  await expect(button(page, "Stranger Things")).toBeVisible();
  await button(page, "Games").click();
  await search(page, 'Orbit "2"');
  await expect(page.getByRole("alert")).toContainText("Remove double quotes");
});

test("a failed search and a failed cast can both be retried", async ({
  page,
}) => {
  let failing = true;
  await page.route("https://api.tvmaze.com/**", (route) =>
    failing ? route.fulfill({ status: 500 }) : route.fallback(),
  );
  await search(page, "Orbit");
  await expect(
    page.getByText("Search failed. Please try again."),
  ).toBeVisible();
  failing = false;
  await button(page, "Retry").click();
  const result = page.getByRole("button", { name: "Orbit", exact: true });
  await expect(result).toBeVisible();
  failing = true;
  await result.click();
  await expect(page.getByText(/^Could not load characters/)).toBeVisible();
  failing = false;
  await button(page, "Retry").click();
  await expect(page.locator("#unranked").getByRole("img")).toHaveCount(2);
});

test("unexpected provider data and empty casts are explained", async ({
  page,
}) => {
  let json: unknown = [{ character: { id: "one" } }];
  await page.route("https://api.tvmaze.com/shows/42/cast", (route) =>
    route.fulfill({ json }),
  );
  await search(page, "Orbit");
  await button(page, "Orbit").click();
  await expect(page.getByText(/returned unexpected data/)).toBeVisible();
  json = [];
  await button(page, "Retry").click();
  await expect(
    page.getByText("Orbit has no characters available."),
  ).toBeVisible();
});

test("the color mode choice survives a reload", async ({ page }) => {
  const toggle = button(page, "Dark mode");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect.poll(background).not.toBe(light);
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await openBoard(page);
});
