import { expect } from "@playwright/test";
import {
  button,
  cast,
  handle,
  image,
  labels,
  openBoard,
  readStorage,
  seedStorage,
  test,
  tier,
} from "./fixtures";

const [alice, bob] = cast;
const savedAt = "2026-01-02T03:04:05.000Z";
const v2 = {
  version: 2,
  savedAt,
  tiers: [
    { name: "Top", items: [alice] },
    { name: "Rest", items: [] },
  ],
  unranked: [bob],
};
const v3 = {
  ...v2,
  version: 3,
  title: "Orbit",
  tiers: [
    { name: "Top", color: "#123456", items: [alice] },
    { name: "Rest", color: "#abcdef", items: [] },
  ],
};

// These keys identify people's existing saves. Changing one orphans them.
for (const [kind, key] of [
  ["Anime", "anime-42"],
  ["Manga", "manga42"],
  ["Games", "game-42"],
] as const) {
  test(kind + " search opens its own cast and save slot", async ({ page }) => {
    await openBoard(page);
    await button(page, "Save").click();
    await page.goto("/");
    await openBoard(page, kind);
    await expect(page.getByAltText("Rae")).toBeVisible();
    await expect(button(page, "Resume")).toHaveCount(0);
    await button(page, "Save").click();
    await expect(page.getByText("Saved in this browser")).toBeVisible();
    expect(await readStorage(page, key)).not.toBeNull();
  });
}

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
  await page.goto("/");
  await openBoard(page);
  await page.getByText("Bob").dragTo(tier(page, "A"));
  const dialog = page.getByRole("dialog");
  await button(page, "Resume").click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(tier(page, "A").getByAltText("Bob")).toBeVisible();
  await button(page, "Resume").click();
  await dialog.getByRole("button", { name: "Resume" }).click();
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
      JSON.stringify({ sorted: [[], [alice]], unsorted: [bob] }),
    );
  }, cast);
  await openBoard(page);
  await button(page, "Resume").click();
  await expect(labels(page)).toHaveText(["S", "A", "B", "C", "D", "E", "F"]);
  await expect(tier(page, "A").getByAltText("Alice")).toBeVisible();
  await expect(page.locator("#unranked").getByAltText("Bob")).toBeVisible();
});

for (const { save, colors } of [
  { save: v2, colors: ["rgb(255, 127, 127)", "rgb(255, 191, 127)"] },
  { save: v3, colors: ["rgb(18, 52, 86)", "rgb(171, 205, 239)"] },
]) {
  test(`version ${save.version} saves still load`, async ({ page }) => {
    await seedStorage(page, { "tv-42": save });
    await openBoard(page);
    await button(page, "Resume").click();
    await expect(labels(page)).toHaveText(["Top", "Rest"]);
    await expect(tier(page, "Top").getByAltText("Alice")).toBeVisible();
    await expect(page.locator("#unranked").getByAltText("Bob")).toBeVisible();
    for (const [i, name] of ["Top", "Rest"].entries())
      await expect(handle(page, name)).toHaveCSS("background-color", colors[i]);
  });
}

// If this fails on purpose, bump saveVersion and add a migration.
test("the stored format stays stable", async ({ page }) => {
  await openBoard(page);
  await page.getByText("Alice").dragTo(tier(page, "S"));
  await button(page, "Save").click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  const colors = [
    "#ff7f7f",
    "#ffbf7f",
    "#ffdf7e",
    "#fdff7f",
    "#bfff7e",
    "#7eff7e",
    "#7effff",
  ];
  expect(JSON.parse((await readStorage(page, "tv-42")) ?? "")).toEqual({
    version: 3,
    savedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
    title: "Orbit",
    imageUrl: image,
    tiers: [..."SABCDEF"].map((name, i) => ({
      name,
      color: colors[i],
      items: i ? [] : [{ ...alice, actor: "Actor 0" }],
    })),
    unranked: [{ ...bob, actor: "Actor 1" }],
  });
});

test("a save from a newer app version is never loaded or overwritten", async ({
  page,
}) => {
  const newer = JSON.stringify({ ...v3, version: 99 });
  await seedStorage(page, { "tv-42": newer });
  await openBoard(page);
  const warning = page.getByText(/saved with a newer version/);
  await expect(warning).toHaveCount(1);
  await expect(button(page, "Resume")).toHaveCount(0);
  await button(page, "Save").click();
  await button(page, "Replace").click();
  // The refused save adds its own message.
  await expect(warning).toHaveCount(2);
  expect(await readStorage(page, "tv-42")).toBe(newer);
});

test("a corrupted save explains itself and leaves the board usable", async ({
  page,
}) => {
  await seedStorage(page, { "tv-42": "{nope" });
  await openBoard(page);
  await expect(page.getByText(/corrupted/)).toBeVisible();
  await expect(button(page, "Resume")).toHaveCount(0);
  await expect(page.locator("#unranked").getByRole("img")).toHaveCount(2);
});

test("saving over an unopened ranking asks first", async ({ page }) => {
  const original = JSON.stringify(v3);
  await seedStorage(page, { "tv-42": original });
  await openBoard(page);
  await button(page, "Save").click();
  await button(page, "Cancel").click();
  expect(await readStorage(page, "tv-42")).toBe(original);
  await button(page, "Save").click();
  await button(page, "Replace").click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  expect(await readStorage(page, "tv-42")).not.toBe(original);
});

test("unsaved changes are guarded until saved", async ({ page }) => {
  const blocksUnload = () =>
    page.evaluate(() => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
  await openBoard(page);
  expect(await blocksUnload()).toBe(false);
  await page.getByText("Alice").dragTo(tier(page, "S"));
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  expect(await blocksUnload()).toBe(true);
  await button(page, "Back to results").click();
  await button(page, "Cancel").click();
  await expect(tier(page, "S").getByAltText("Alice")).toBeVisible();
  await button(page, "Save").click();
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);
  expect(await blocksUnload()).toBe(false);
  // Playwright dismisses dialogs by default, so a prompt here would block this.
  await button(page, "Back to results").click();
  await expect(
    page.getByRole("heading", { name: "What are you ranking?" }),
  ).toBeVisible();
});

test("unsaved work comes back after a reload and can be discarded", async ({
  page,
}) => {
  await openBoard(page);
  await page.getByText("Alice").dragTo(tier(page, "S"));
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  page.on("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await expect(page.getByText("Restored your unsaved changes")).toBeVisible();
  await expect(tier(page, "S").getByAltText("Alice")).toBeVisible();
  await button(page, "Discard").click();
  await page
    .getByRole("dialog", { name: "Discard unsaved changes?" })
    .getByRole("button", { name: "Discard" })
    .click();
  await expect(page.locator("#unranked").getByAltText("Alice")).toBeVisible();
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);
  expect(await readStorage(page, "draft:tv-42")).toBeNull();
});

test("opening another saved list asks about unsaved changes", async ({
  page,
}) => {
  await seedStorage(page, { "game-42": { ...v3, title: "Orbit games" } });
  await openBoard(page);
  await page.getByText("Alice").dragTo(tier(page, "S"));
  await button(page, "Saved lists (1)").click();
  await button(page, "Resume Orbit games").click();
  await page
    .getByRole("dialog", { name: "Save before you leave?" })
    .getByRole("button", { name: "Save" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Orbit games", level: 1 }),
  ).toBeVisible();
  await expect(tier(page, "Top").getByAltText("Alice")).toBeVisible();
  // The first board was saved on the way out.
  expect(await readStorage(page, "tv-42")).not.toBeNull();
  await expect(button(page, "Saved lists (2)")).toBeVisible();
});

test("saved lists can be previewed, resumed, deleted and restored", async ({
  page,
}) => {
  await seedStorage(page, {
    "tv-42": v3,
    "anime-chart-rated-25": {
      ...v3,
      title: undefined,
      savedAt: "2025-01-01T00:00:00.000Z",
    },
    "anime-season-2024-fall-inclusive-All": "{nope",
    "unrelated-preference": "list",
  });
  await button(page, "Saved lists (3)").click();
  const panel = page.getByRole("dialog", { name: "Saved lists" });
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText([
    "Orbit",
    "Highest rated anime · Top 25",
    "Fall 2024 Anime",
  ]);
  await expect(panel.getByText("1 of 2 ranked")).toHaveCount(2);
  await expect(button(page, "Resume Fall 2024 Anime")).toHaveCount(0);
  await button(page, "Preview Orbit").click();
  await expect(panel.getByAltText("Alice")).toBeVisible();

  await button(page, "Delete Orbit").click();
  expect(await readStorage(page, "tv-42")).toBeNull();
  await button(page, "Undo deleting Orbit").click();
  expect(await readStorage(page, "tv-42")).toBe(JSON.stringify(v3));

  await button(page, "Resume Orbit").click();
  await expect(tier(page, "Top").getByAltText("Alice")).toBeVisible();
  await button(page, "Back to saved lists").click();
  await expect(panel).toBeVisible();
});

test("older saves without a title look one up", async ({ page }) => {
  await seedStorage(page, { "tv-42": v2 });
  await button(page, "Saved lists (1)").click();
  await button(page, "Resume Orbit").click();
  await expect(
    page.getByRole("heading", { name: "Orbit", level: 1 }),
  ).toBeVisible();
});
