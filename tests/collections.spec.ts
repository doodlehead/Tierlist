import { expect } from "@playwright/test";
import { button, labels, readStorage, test, tier } from "./fixtures";

test.beforeEach(async ({ page }) => {
  // The season picker opens on the current season. Time still advances, because
  // the request queue waits on it.
  await page.clock.install({ time: new Date("2026-11-15T12:00:00") });
  await page.reload();
  await button(page, "Anime titles").click();
});

test("a chart can be ranked, saved and resumed", async ({ page }) => {
  await button(page, "Highest rated").click();
  await page.getByLabel("Number of titles").selectOption("50");
  await button(page, "Start ranking").click();
  const pool = page.locator("#unranked");
  await expect(pool.getByRole("img")).toHaveCount(50);
  await expect(pool.getByRole("img").first()).toHaveAttribute("alt", "Rated 1");
  await expect(labels(page)).toHaveText([
    "S",
    "A",
    "B",
    "C",
    "D",
    "E",
    "Haven’t seen",
  ]);
  await button(page, "Quick assign Rated 1").click();
  await page.getByRole("menuitemradio", { name: "Haven’t seen" }).click();
  await button(page, "Save").click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  expect(await readStorage(page, "anime-chart-rated-50")).not.toBeNull();
  await button(page, "Back to collections").click();
  await button(page, "Resume").click();
  await expect(
    tier(page, "Haven’t seen").getByAltText("Rated 1"),
  ).toBeVisible();
});

test("a full season loads every page", async ({ page }) => {
  await button(page, "By season").click();
  await expect(button(page, "Fall")).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Include continuing shows").check();
  await page.getByLabel("Number of titles").selectOption("All");
  await button(page, "Start ranking").click();
  await expect(page.locator("#unranked").getByRole("img")).toHaveCount(120);
  await button(page, "Save").click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  expect(
    await readStorage(page, "anime-season-2026-fall-inclusive-All"),
  ).not.toBeNull();
});

test("a short season limits sizes and premieres save separately", async ({
  page,
}) => {
  await button(page, "By season").click();
  await button(page, "Winter").click();
  await expect(page.getByLabel("Include continuing shows")).not.toBeChecked();
  await button(page, "Previous year").click();
  const sizes = page.getByLabel("Number of titles");
  await expect(sizes.getByRole("option", { name: "Top 50" })).toBeDisabled();
  await button(page, "Start ranking").click();
  await expect(
    page.getByRole("heading", { name: "Winter 2025 Anime Premieres · Top 25" }),
  ).toBeVisible();
  await expect(page.locator("#unranked").getByRole("img")).toHaveCount(25);
  await button(page, "Save").click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  expect(
    await readStorage(page, "anime-season-2025-winter-premieres-25"),
  ).not.toBeNull();
});

test("a collection preview can be browsed, filtered and chosen", async ({
  page,
}) => {
  await button(page, "Show preview for Most popular").click();
  const dialog = page.getByRole("dialog", {
    name: "Most popular anime Top 25",
  });
  const titles = dialog.getByRole("group", { name: "Anime titles" });
  const details = dialog.getByRole("region", { name: "Title details" });
  await expect(titles.getByRole("button")).toHaveCount(25);
  await titles.getByRole("button", { name: "Popular 3", exact: true }).hover();
  await expect(details.getByRole("heading")).toHaveText("3 Popular 3");
  await titles.getByRole("button", { name: "Popular 3", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(details.getByRole("heading")).toHaveText("4 Popular 4");
  await dialog.getByLabel("Find a title").fill("popular 12");
  await expect(titles.getByRole("button")).toHaveCount(1);
  await expect(details.getByRole("heading")).toHaveText("12 Popular 12");
  await expect(details).toContainText("TV · 12 episodes");
  await dialog.getByRole("button", { name: "Choose Most popular" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(button(page, "Most popular")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a failed collection can be retried", async ({ page }) => {
  let failing = true;
  await page.route("https://api.tenrai.org/v1/top/anime*", (route) =>
    failing ? route.fulfill({ status: 500 }) : route.fallback(),
  );
  await page.reload();
  await button(page, "Anime titles").click();
  await button(page, "Highest rated").click();
  await expect(
    page.getByText("Could not load this anime collection."),
  ).toBeVisible({ timeout: 10_000 });
  failing = false;
  await button(page, "Retry").click();
  await expect(button(page, "Start ranking")).toBeEnabled();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 810 } });

  test("the unranked tray expands and collapses", async ({ page }) => {
    await button(page, "Highest rated").tap();
    await button(page, "Start ranking").tap();
    const last = page.getByAltText("Rated 25", { exact: true });
    await expect(last).not.toBeInViewport();
    const pool = page.locator("#unranked");
    const height = async () => (await pool.boundingBox())?.height ?? 0;
    const collapsed = await height();
    await button(page, "Show all unranked anime").tap();
    await expect.poll(height).toBeGreaterThan(collapsed);
    await button(page, "Collapse unranked tray").tap();
    await expect.poll(height).toBe(collapsed);
  });
});
