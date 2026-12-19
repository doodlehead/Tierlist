import { expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { cast, openBoard, test } from "./fixtures";

const tier = (page: Page, name: string) =>
  page.getByRole("group", { name: "Tier " + name, exact: true });
const handle = (page: Page, name: string) =>
  tier(page, name).getByRole("button", { name: /Rename tier/ });
const labels = (page: Page) =>
  page.getByRole("button", { name: /^Rename tier / });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

for (const kind of ["Anime", "Manga"] as const) {
  test(kind + " search opens its own cast and save slot", async ({ page }) => {
    await openBoard(page);
    await button(page, "Save").click();
    await page.reload();
    await openBoard(page, kind);
    await expect(page.getByAltText("Rae")).toBeVisible();
    await expect(button(page, "Load")).toHaveCount(0);
  });
}

test("TV cast is deduplicated and cards can move between tiers and back", async ({
  page,
}) => {
  await openBoard(page);
  const pool = page.locator("#unranked");
  await expect(pool.getByRole("img")).toHaveCount(2);
  const alice = page.getByText("Alice", { exact: true });
  await alice.dragTo(tier(page, "S"));
  await expect(tier(page, "S").getByAltText("Alice")).toBeVisible();
  await alice.dragTo(tier(page, "B"));
  await expect(tier(page, "S").getByRole("img")).toHaveCount(0);
  await expect(tier(page, "B").getByAltText("Alice")).toBeVisible();
  await alice.dragTo(pool);
  await expect(pool.getByAltText("Alice")).toBeVisible();
  await expect(page.getByRole("img", { name: "Alice" })).toHaveCount(1);
});

test("insert, rename and remove a tier without losing its cards", async ({
  page,
}) => {
  await openBoard(page);
  await button(page, "Add tier").click();
  const name = page.getByLabel("Tier name");
  await name.fill("   ");
  await expect(button(page, "Add")).toBeDisabled();
  await name.fill("  Favorites  ");
  await page.getByRole("combobox", { name: "Position" }).click();
  await page.getByRole("option", { name: "Below A", exact: true }).click();
  await button(page, "Add").click();
  await expect(labels(page)).toHaveText([
    "S",
    "A",
    "Favorites",
    "B",
    "C",
    "D",
    "E",
    "F",
  ]);
  await page.getByText("Bob").dragTo(tier(page, "Favorites"));
  await button(page, "Actions for tier Favorites").click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await name.fill("Best");
  await button(page, "Rename").click();
  await expect(tier(page, "Best").getByAltText("Bob")).toBeVisible();
  await button(page, "Actions for tier Best").click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await button(page, "Delete tier").click();
  await expect(labels(page)).toHaveText(["S", "A", "B", "C", "D", "E", "F"]);
  await expect(page.locator("#unranked").getByAltText("Bob")).toBeVisible();
  await expect(page.getByAltText("Bob")).toHaveCount(1);
});

test("dragging and keyboard moves preserve the row and focus", async ({
  page,
}) => {
  await openBoard(page);
  await page.getByText("Alice").dragTo(tier(page, "S"));
  const label = handle(page, "S");
  await expect(label).toHaveCSS("cursor", "grab");
  await label.dragTo(handle(page, "B"));
  await expect(labels(page)).toHaveText(["A", "B", "S", "C", "D", "E", "F"]);
  await label.press("ArrowDown");
  await expect(labels(page)).toHaveText(["A", "B", "C", "S", "D", "E", "F"]);
  await expect(label).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(labels(page)).toHaveText(["A", "B", "S", "C", "D", "E", "F"]);
  await expect(tier(page, "S").getByAltText("Alice")).toBeVisible();
});

test("custom order and rankings survive reload and require confirmation to overwrite edits", async ({
  page,
}) => {
  await openBoard(page);
  await button(page, "Rename tier F").click();
  await page.getByLabel("Tier name").fill("First");
  await button(page, "Rename").click();
  await button(page, "Actions for tier First").click();
  await page.getByRole("menuitem", { name: "Move" }).click();
  await page.getByRole("combobox", { name: "Position" }).click();
  await page.getByRole("option", { name: "At the top" }).click();
  await button(page, "Move").click();
  await page.getByText("Alice").dragTo(tier(page, "First"));
  await button(page, "Save").click();
  await page.reload();
  await openBoard(page);
  await page.getByText("Bob").dragTo(tier(page, "A"));
  await button(page, "Load").click();
  await button(page, "No").click();
  await expect(tier(page, "A").getByAltText("Bob")).toBeVisible();
  await button(page, "Load").click();
  await button(page, "Yes").click();
  await expect(labels(page)).toHaveText([
    "First",
    "S",
    "A",
    "B",
    "C",
    "D",
    "E",
  ]);
  await expect(tier(page, "First").getByAltText("Alice")).toBeVisible();
  await expect(page.locator("#unranked").getByAltText("Bob")).toBeVisible();
});

test("saves from before custom tiers still load", async ({ page }) => {
  await page.evaluate(([alice, bob]) => {
    localStorage.setItem(
      "tv-42",
      JSON.stringify({ sorted: [[], [alice]], unsorted: [bob] })
    );
  }, cast);
  await openBoard(page);
  await button(page, "Load").click();
  await expect(labels(page)).toHaveText(["S", "A", "B", "C", "D", "E", "F"]);
  await expect(tier(page, "A").getByAltText("Alice")).toBeVisible();
  await expect(page.locator("#unranked").getByAltText("Bob")).toBeVisible();
});

test("download produces a PNG of the board", async ({ page }) => {
  await openBoard(page);
  const pending = page.waitForEvent("download");
  await button(page, "Download image").click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("tierlist-tv-42.png");
  const png = await readFile(await download.path());
  expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  // The PNG header holds pixel width and height at offsets 16 and 20.
  expect(png.readUInt32BE(16)).toBeGreaterThan(0);
  expect(png.readUInt32BE(20)).toBeGreaterThan(0);
});

test.describe("touch controls", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 810 } });

  test("tap to assign on a narrow screen", async ({ page }) => {
    await openBoard(page);
    await button(page, "Quick assign Alice").tap();
    const choice = page.getByRole("menuitemradio", { name: "F", exact: true });
    await expect(choice).toBeInViewport({ ratio: 1 });
    await choice.tap();
    await expect(tier(page, "F").getByAltText("Alice")).toBeVisible();
  });

  test("dragging a tier commits the move while tapping the label opens rename", async ({
    page,
  }) => {
    await openBoard(page);
    const start = await handle(page, "A").boundingBox();
    const end = await handle(page, "C").boundingBox();
    if (!start || !end) throw new Error("Expected visible drag handles");

    // Playwright's dragTo uses a mouse. Send a real touch sequence to
    // exercise Sortable's separate touch path, including release.
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          y === undefined ? [] : [{ x: start.x + start.width / 2, y }],
      });
    const y = start.y + start.height / 2;
    await touch("touchStart", y);
    await touch("touchMove", y + 12);
    await touch("touchMove", end.y + end.height * 0.75);
    // A preview clone lives outside the app until the finger lifts.
    const expected = ["S", "B", "C", "A", "D", "E", "F"];
    await expect(
      page.locator("#app").getByRole("button", { name: /^Rename tier / })
    ).toHaveText(expected);
    await touch("touchEnd");
    await expect(labels(page)).toHaveText(expected);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await handle(page, "A").tap();
    await expect(
      page.getByRole("dialog", { name: /Rename tier/ })
    ).toBeVisible();
  });
});

test("quick assign follows custom tiers and moves a card without duplicating it", async ({
  page,
}) => {
  await openBoard(page);
  await handle(page, "A").click();
  await page.getByLabel("Tier name").fill("Favorites");
  await button(page, "Rename").click();
  await handle(page, "Favorites").press("ArrowUp");
  const alice = page.getByAltText("Alice");
  const menu = page.getByRole("menu", { name: "Quick assign Alice" });
  const choices = menu.getByRole("menuitemradio");
  await alice.click({ button: "right" });
  await expect(choices).toHaveText([
    "Favorites",
    "S",
    "B",
    "C",
    "D",
    "E",
    "F",
    "Unranked",
  ]);
  await choices.first().click();
  await expect(tier(page, "Favorites").getByAltText("Alice")).toBeVisible();
  await page.getByText("Alice", { exact: true }).click({ button: "right" });
  await expect(choices.first()).toHaveAttribute("aria-checked", "true");
  await choices.nth(1).click();
  await expect(tier(page, "S").getByAltText("Alice")).toBeVisible();
  await alice.click({ button: "right" });
  await choices.last().click();
  await expect(page.locator("#unranked").getByAltText("Alice")).toBeVisible();
  await expect(alice).toHaveCount(1);
});

test("quick assign supports dismissal and keyboard selection", async ({
  page,
}) => {
  await openBoard(page);
  const bob = button(page, "Quick assign Bob");
  await bob.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bob).toBeFocused();
  await bob.press("Enter");
  await expect(page.getByRole("menuitemradio").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(tier(page, "A").getByAltText("Bob")).toBeVisible();
  await expect(bob).toBeFocused();
});
