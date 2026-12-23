import { expect } from "@playwright/test";
import { button, handle, labels, openBoard, test, tier } from "./fixtures";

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
      page.locator("#app").getByRole("button", { name: /^Rename tier / }),
    ).toHaveText(expected);
    await touch("touchEnd");
    await expect(labels(page)).toHaveText(expected);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await handle(page, "A").tap();
    await expect(
      page.getByRole("dialog", { name: /Rename tier/ }),
    ).toBeVisible();
  });

  test("holding a portrait drags it into a tier", async ({ page }) => {
    await openBoard(page);
    const start = await button(page, "Quick assign Alice").boundingBox();
    const end = await tier(page, "A").boundingBox();
    if (!start || !end) throw new Error("Expected a visible tile and tier");
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove", x: number, y: number) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [{ x, y }],
      });
    const x = start.x + start.width / 2;
    const y = start.y + start.height / 2;
    await touch("touchStart", x, y);
    // Outlast the hold delay that lets quick swipes scroll the page.
    await page.waitForTimeout(250);
    await touch("touchMove", x, y + 12);
    // Aim for the card area, to the right of the tier's label.
    const targetX = end.x + end.width / 2;
    const targetY = end.y + end.height / 2;
    await touch("touchMove", targetX, targetY - 5);
    await touch("touchMove", targetX, targetY);
    await expect(tier(page, "A").getByAltText("Alice")).toBeVisible();
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(tier(page, "A").getByAltText("Alice")).toBeVisible();
    await expect(page.getByAltText("Alice")).toHaveCount(1);
    await expect(page.getByRole("menu")).toHaveCount(0);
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
  // Focus stays in the tray, ready for the next character.
  await expect(button(page, "Quick assign Alice")).toBeFocused();
});

test("cards can be reordered within a tier", async ({ page }) => {
  await openBoard(page);
  await page.getByText("Alice").dragTo(tier(page, "S"));
  await button(page, "Quick assign Bob").click();
  await page.getByRole("menuitemradio", { name: "S", exact: true }).click();
  const names = () =>
    tier(page, "S")
      .getByRole("img")
      .evaluateAll((images) =>
        images.map((image) => image.getAttribute("alt")),
      );
  await expect.poll(names).toEqual(["Alice", "Bob"]);
  await page.getByText("Bob", { exact: true }).dragTo(page.getByText("Alice"));
  await expect.poll(names).toEqual(["Bob", "Alice"]);
});

test("a large cast can be searched and sorted", async ({ page }) => {
  // Out of order, and too many to take in at a glance.
  const names = ["Zoë Quill", ..."MLKJIHGFEDCB"].map((name) => name + " Moon");
  await page.route("https://api.tvmaze.com/shows/42/cast", (route) =>
    route.fulfill({
      json: names.map((name, id) => ({
        character: { id, name, image: null },
        person: { name: "Actor" },
      })),
    }),
  );
  await openBoard(page);
  const tiles = page
    .locator("#unranked")
    .getByRole("button", { name: /^Quick assign / });
  const order = (list: string[]) => list.map((name) => "Quick assign " + name);
  const labels = () =>
    tiles.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-label")),
    );
  await expect.poll(labels).toEqual(order(names));
  const sort = page.getByLabel("Sort characters");
  await sort.selectOption("Alphabetical");
  await expect.poll(labels).toEqual(order([...names].reverse()));
  await sort.selectOption("Default order");
  await expect.poll(labels).toEqual(order(names));
  // Sorting only changes the view.
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);

  const find = page.getByLabel("Find a character");
  await find.fill("nobody");
  await expect(page.getByText(/^No one unranked matches/)).toBeVisible();
  await find.fill("quill zoe");
  await expect.poll(labels).toEqual(order(["Zoë Quill Moon"]));
  await button(page, "Quick assign Zoë Quill Moon").click();
  await page.getByRole("menuitemradio", { name: "S", exact: true }).click();
  // Ranking the last match brings everyone else back.
  await expect(find).toHaveValue("");
  await expect(tiles).toHaveCount(12);
});

test("tier colors can come from the palette or a custom value", async ({
  page,
}) => {
  await openBoard(page);
  const recolor = async (choose: () => Promise<void>) => {
    await button(page, "Actions for tier S").click();
    await page.getByRole("menuitem", { name: "Change color" }).click();
    await choose();
    await button(page, "Apply").click();
  };
  await recolor(() => button(page, "Purple").click());
  await expect(handle(page, "S")).toHaveCSS(
    "background-color",
    "rgb(191, 127, 191)",
  );
  await recolor(() => page.getByLabel("Custom color").last().fill("#123456"));
  await expect(handle(page, "S")).toHaveCSS(
    "background-color",
    "rgb(18, 52, 86)",
  );
});

test("the unranked tray resizes by mouse and keyboard", async ({ page }) => {
  await openBoard(page);
  const separator = page.getByRole("separator", {
    name: "Resize unranked tray",
  });
  await expect(separator).toHaveAttribute("aria-valuenow", "312");
  await separator.press("ArrowLeft");
  await expect(separator).toHaveAttribute("aria-valuenow", "336");
  await separator.press("Home");
  await expect(separator).toHaveAttribute("aria-valuenow", "232");
  const box = await separator.boundingBox();
  if (!box) throw new Error("Expected a visible resize handle");
  const x = box.x + box.width / 2;
  const y = box.y + Math.min(box.height / 2, 100);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 50, y);
  await page.mouse.up();
  await expect(separator).toHaveAttribute("aria-valuenow", "282");
});
