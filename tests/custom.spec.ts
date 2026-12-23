import { expect, type Page } from "@playwright/test";
import {
  assign,
  button,
  lists,
  openList,
  photo,
  readStorage,
  seedStorage,
  test,
  tier,
  tile,
} from "./fixtures";

const pool = (page: Page) => page.locator("#unranked");
const picture = (page: Page, name: string) => tile(page, name).locator("img");
const itemMenu = async (page: Page, name: string, action: string) => {
  await tile(page, name).click();
  await page.getByRole("menuitem", { name: action }).click();
};

test("a category becomes an unranked board with fitting pictures", async ({
  page,
}) => {
  await openList(page, "  Dog   breeds ");
  await expect(
    page.getByRole("heading", { name: "Dog breeds", level: 1 }),
  ).toBeFocused();
  await expect(pool(page).getByRole("button")).toHaveText(
    lists["dog breeds"].items,
  );
  // The breed, not the athlete.
  await expect(picture(page, "Boxer")).toHaveAttribute(
    "src",
    photo("Boxer (dog breed)"),
  );
  await expect(picture(page, "Beagle")).toHaveAttribute("src", photo("Beagle"));
  await expect(picture(page, "Collie")).toHaveAttribute(
    "src",
    photo("Collie (dog)"),
  );
  // "Husky (dog breed)" is ambiguous, so plain "Husky" can't be trusted.
  await expect(picture(page, "Husky")).toHaveCount(0);
  await expect(picture(page, "Dachshund")).toHaveCount(0);

  // Names without a picture take up the same space, and still drag.
  const size = async (name: string) => {
    const box = await tile(page, name).boundingBox();
    return [box?.width, box?.height].map((side) => Math.round(side ?? 0));
  };
  expect(await size("Husky")).toEqual(await size("Boxer"));
  expect(await size("Dachshund")).toEqual(await size("Boxer"));
  await tile(page, "Husky").dragTo(tier(page, "S"));
  await expect(tier(page, "S").getByText("Husky")).toBeVisible();
});

test("ideas stay as text unless most of them have pictures", async ({
  page,
}) => {
  await openList(page, "airport annoyances");
  // Wikipedia has a picture for "Fees", but it wouldn't fit.
  await expect(pool(page).getByRole("button")).toHaveCount(3);
  await expect(pool(page).locator("img")).toHaveCount(0);
  await button(page, "Back to categories").click();
  await openList(page, "pixar characters");
  await expect(picture(page, "WALL-E")).toBeVisible();
  await expect(picture(page, "Dory")).toBeVisible();
  await expect(picture(page, "Boo")).toHaveCount(0);
});

test("lists still open when Wikipedia is unavailable", async ({ page }) => {
  await page.route("https://en.wikipedia.org/**", (route) =>
    route.fulfill({ status: 429 }),
  );
  await openList(page, "dog breeds");
  await expect(pool(page).getByRole("button")).toHaveCount(5);
  await expect(pool(page).locator("img")).toHaveCount(0);
});

test("an idea opens its own list and Back returns to it", async ({ page }) => {
  await button(page, "Anything").click();
  await button(page, "Dog breeds").click();
  await expect(tile(page, "Boxer")).toBeVisible();
  await page.goBack();
  await expect(button(page, "Dog breeds")).toBeFocused();
  await page.goForward();
  await expect(tile(page, "Boxer")).toBeVisible();
});

test("unusable categories and failures are explained", async ({ page }) => {
  let status = 429;
  await page.route("**/api/items?*", (route) =>
    status === 200
      ? route.fulfill({ json: { items: [], kinds: [] } })
      : route.fulfill({ status }),
  );
  await button(page, "Anything").click();
  const field = page.getByLabel("Category to rank");
  const alert = page.getByRole("alert");
  await field.fill(" ! ");
  await button(page, "Make list").click();
  await expect(alert).toContainText("at least two characters");
  await expect(field).toHaveAttribute("aria-invalid", "true");

  await field.fill("dog breeds");
  await field.press("Enter");
  await expect(alert).toContainText("Too many lists at once");
  status = 502;
  await button(page, "Retry").click();
  await expect(alert).toContainText("Could not make a list");

  // The model had nothing to offer, so asking again wouldn't help.
  status = 200;
  await button(page, "Retry").click();
  await expect(alert).toContainText("Couldn’t make a list from “dog breeds”");
  await expect(button(page, "Retry")).toHaveCount(0);
  await button(page, "Start with an empty list").click();
  await expect(
    page.getByText("Add everything you want to rank."),
  ).toBeVisible();
  const name = page.getByRole("textbox", { name: "Item name" });
  await name.fill("Beagle");
  await name.press("Enter");
  await expect(picture(page, "Beagle")).toBeVisible();
  // Ready for the next one.
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("");
});

test("changing the category stops the list being made", async ({ page }) => {
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/items?q=airport*", async (route) => {
    await held;
    // The page has given up on this one.
    await route.fulfill({ json: lists["airport annoyances"] }).catch(() => {});
  });
  await button(page, "Anything").click();
  const field = page.getByLabel("Category to rank");
  await field.fill("airport annoyances");
  await button(page, "Make list").click();
  const progress = page.getByText("Making your list of airport annoyances…");
  await expect(progress).toBeVisible();
  await field.fill("dog breeds");
  await expect(progress).toHaveCount(0);
  await button(page, "Make list").click();
  await expect(tile(page, "Boxer")).toBeVisible();
  answer();
  await expect(
    page.getByRole("heading", { name: "Dog breeds", level: 1 }),
  ).toBeVisible();
  await expect(tile(page, "Fees")).toHaveCount(0);
});

test("items can be added, but not twice", async ({ page }) => {
  await openList(page, "dog breeds");
  await button(page, "Add item").click();
  const name = page.getByRole("textbox", { name: "Item name" });
  await name.fill("  Poodle ");
  await button(page, "Add").click();
  await expect(pool(page).getByRole("button").first()).toHaveText("Poodle");
  // Other items show that this is a list of dog breeds.
  await expect(picture(page, "Poodle")).toHaveAttribute(
    "src",
    photo("Poodle (dog breed)"),
  );
  await name.fill("BOXER");
  await name.press("Enter");
  await expect(page.getByRole("alert")).toHaveText(
    "That’s already on this board.",
  );
  await expect(pool(page).getByRole("button")).toHaveCount(6);
  await name.press("Escape");
  await expect(name).toHaveCount(0);
  await expect(button(page, "Add item")).toBeFocused();
});

test("items can be renamed and lose their picture", async ({ page }) => {
  await openList(page, "dog breeds");
  await assign(page, "Boxer", "S");
  await itemMenu(page, "Boxer", "Rename");
  const dialog = page.getByRole("dialog", { name: "Rename item" });
  const name = dialog.getByLabel("Item name");
  const rename = dialog.getByRole("button", { name: "Rename" });
  await name.fill("beagle");
  await expect(dialog.getByText("That’s already on this board.")).toBeVisible();
  await expect(rename).toBeDisabled();
  await name.fill("Rocky");
  await rename.click();
  await expect(tier(page, "S").getByAltText("Rocky")).toBeVisible();
  await expect(tile(page, "Boxer")).toHaveCount(0);

  await itemMenu(page, "Rocky", "Remove picture");
  await expect(picture(page, "Rocky")).toHaveCount(0);
  await expect(tile(page, "Rocky")).toBeFocused();
  await tile(page, "Rocky").click();
  await expect(page.getByRole("menuitem")).toHaveText([
    "Choose picture",
    "Rename",
    "Remove from list",
  ]);
});

test("a removed item can be put back where it was", async ({ page }) => {
  await openList(page, "dog breeds");
  for (const name of ["Boxer", "Husky", "Beagle"])
    await assign(page, name, "A");
  // By keyboard: the last choice is one step up from the first.
  await tile(page, "Husky").press("Enter");
  await expect(page.getByRole("menuitemradio").first()).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Removed “Husky”")).toBeVisible();
  await expect(tile(page, "Husky")).toHaveCount(0);
  await expect(tile(page, "Beagle")).toBeFocused();
  await button(page, "Undo").click();
  await expect(
    tier(page, "A").getByRole("button", { name: /^Quick assign / }),
  ).toHaveText(["Boxer", "Husky", "Beagle"]);
  await expect(tile(page, "Husky")).toBeFocused();
});

test("characters and anime can't be edited", async ({ page }) => {
  await button(page, "Stranger Things").click();
  await tile(page, "Alice").click();
  await expect(page.getByRole("menuitemradio").first()).toBeVisible();
  await expect(page.getByRole("menuitem")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(button(page, "Add item")).toHaveCount(0);
});

// These keys and fields identify people's existing saves, so keep them stable.
test("edits survive a reload, and lists can be saved and resumed", async ({
  page,
}) => {
  await openList(page, "Dog breeds");
  await assign(page, "Boxer", "S");
  await assign(page, "Husky", "S");
  await itemMenu(page, "Collie", "Remove from list");
  await itemMenu(page, "Dachshund", "Rename");
  await page.getByLabel("Item name").fill("Sausage dog");
  await button(page, "Rename").click();
  await expect(tile(page, "Sausage dog")).toBeVisible();

  page.on("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await expect(page.getByText("Restored your unsaved changes")).toBeVisible();
  await expect(tile(page, "Sausage dog")).toBeVisible();
  await expect(tile(page, "Collie")).toHaveCount(0);
  await button(page, "Save").click();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  const save = JSON.parse(
    (await readStorage(page, "custom-dog breeds")) ?? "",
  ) as { tiers: { items: unknown[] }[] };
  expect(save).toMatchObject({ version: 3, title: "Dog breeds" });
  expect(save.tiers[0].items).toEqual([
    {
      id: 1,
      name: "Boxer",
      article: "Boxer (dog breed)",
      imageUrl: photo("Boxer (dog breed)"),
    },
    { id: 4, name: "Husky" },
  ]);

  await button(page, "Back to categories").click();
  await button(page, "Saved lists (1)").click();
  const panel = page.getByRole("dialog", { name: "Saved lists" });
  await expect(panel.getByText("Custom · 2 of 4 ranked")).toBeVisible();
  await button(page, "Preview Dog breeds").click();
  await expect(panel.getByAltText("Boxer")).toBeVisible();
  await expect(panel.getByText("Husky")).toBeVisible();
  await button(page, "Resume Dog breeds").click();
  await expect(tier(page, "S").getByText("Husky")).toBeVisible();
  await expect(tile(page, "Sausage dog")).toBeVisible();
  // A resumed list can still grow.
  await expect(button(page, "Add item")).toBeVisible();
});

test("a full list explains why it can't grow", async ({ page }) => {
  await seedStorage(page, {
    "custom-numbers": {
      version: 3,
      savedAt: "2026-01-02T03:04:05.000Z",
      title: "Numbers",
      tiers: [{ name: "S", color: "#ff7f7f", items: [] }],
      unranked: Array.from({ length: 200 }, (_, i) => ({
        id: i + 1,
        name: `Number ${i + 1}`,
      })),
    },
  });
  await button(page, "Saved lists (1)").click();
  await button(page, "Resume Numbers").click();
  await button(page, "Add item").click();
  const name = page.getByRole("textbox", { name: "Item name" });
  await name.fill("One more");
  await name.press("Enter");
  await expect(page.getByRole("alert")).toHaveText(
    "A list can hold up to 200 items.",
  );
});

test("the tray stays tidy at its narrowest", async ({ page }) => {
  await openList(page, "dog breeds");
  await page
    .getByRole("separator", { name: "Resize unranked tray" })
    .press("Home");
  // The button keeps only its icon, which leaves the hint on one line.
  await expect(page.getByText("Add item", { exact: true })).toBeHidden();
  const lines = await page
    .getByText("Drag or select to rank.")
    .evaluate((hint) => {
      const range = document.createRange();
      range.selectNodeContents(hint.firstChild!);
      return range.getClientRects().length;
    });
  expect(lines).toBe(1);
  await button(page, "Add item").click();
  await expect(page.getByRole("textbox", { name: "Item name" })).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 810 } });

  test("a list can be ranked and edited by touch", async ({ page }) => {
    await openList(page, "dog breeds");
    await tile(page, "Husky").tap();
    await page.getByRole("menuitemradio", { name: "S", exact: true }).tap();
    await expect(tier(page, "S").getByText("Husky")).toBeVisible();
    await tile(page, "Husky").tap();
    const remove = page.getByRole("menuitem", { name: "Remove from list" });
    await remove.scrollIntoViewIfNeeded();
    await expect(remove).toBeInViewport({ ratio: 1 });
    await remove.tap();
    await button(page, "Undo").tap();
    await expect(tier(page, "S").getByText("Husky")).toBeVisible();
    await button(page, "Add item").tap();
    await page.getByRole("textbox", { name: "Item name" }).fill("Poodle");
    await button(page, "Add").tap();
    await expect(picture(page, "Poodle")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
});
