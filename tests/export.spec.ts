import { expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { button, openBoard, test, tier } from "./fixtures";

test("download produces a JPEG of the board", async ({ page }) => {
  await openBoard(page);
  const pending = page.waitForEvent("download");
  await button(page, "Download image").click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("orbit-tierlist.jpg");
  const jpeg = await readFile(await download.path());
  expect(jpeg.subarray(0, 3).toString("hex")).toBe("ffd8ff");
});

const top = [255, 127, 127];
const bottom = [126, 255, 255];

// Look for tier label colors in the preview, so a blank or cropped image fails.
const previewShows = (page: Page, color: number[]) =>
  page
    .getByAltText("Preview of the Orbit tier list")
    .evaluate((node, color) => {
      const image = node as HTMLImageElement;
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      let matches = 0;
      for (let i = 0; i < data.length; i += 4)
        if (color.every((value, c) => Math.abs(data[i + c] - value) < 4))
          matches++;
      return matches > 500;
    }, color);

test("download options control the exported image", async ({ page }) => {
  await openBoard(page);
  await page.getByText("Alice").dragTo(tier(page, "S"));
  await button(page, "Download options").click();
  const dialog = page.getByRole("dialog", { name: "Download options" });
  const download = dialog.getByRole("button", {
    name: "Download",
    exact: true,
  });
  const size = dialog.getByText(/\d+ × \d+ px/);

  await dialog.getByRole("radio", { name: "PNG" }).check({ force: true });
  await dialog
    .getByRole("radio", { name: /Small 1100/ })
    .check({ force: true });
  await expect(size).toContainText("1100 × ");
  await expect(download).toBeEnabled();
  expect(await previewShows(page, top)).toBe(true);
  expect(await previewShows(page, bottom)).toBe(true);
  const height = async () =>
    Number(/× (\d+) px/.exec((await size.textContent()) ?? "")?.[1]);
  const ranked = await height();

  // Unranked characters are left out unless someone asks for them.
  const unranked = dialog.getByRole("checkbox", { name: "Unranked (1)" });
  await expect(unranked).not.toBeChecked();
  await unranked.check();
  await expect(download).toBeEnabled();
  expect(await height()).toBeGreaterThan(ranked);
  await unranked.uncheck();
  await expect(download).toBeEnabled();
  expect(await height()).toBe(ranked);
  await dialog.getByRole("checkbox", { name: "Empty tiers (6)" }).uncheck();
  await expect(download).toBeEnabled();
  const compact = await height();
  expect(compact).toBeLessThan(ranked);
  expect(await previewShows(page, top)).toBe(true);
  expect(await previewShows(page, bottom)).toBe(false);

  const pending = page.waitForEvent("download");
  await download.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("orbit-tierlist.png");
  const png = await readFile(await file.path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1100, compact]);
  await expect(dialog).toHaveCount(0);
});

test("WebP downloads and options can be reset", async ({ page }) => {
  await openBoard(page);
  await button(page, "Download options").click();
  const dialog = page.getByRole("dialog", { name: "Download options" });
  await dialog.getByRole("radio", { name: "WebP" }).check({ force: true });
  const pending = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download", exact: true }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("orbit-tierlist.webp");
  const webp = await readFile(await file.path());
  expect(webp.subarray(8, 12).toString()).toBe("WEBP");
  await button(page, "Download options").click();
  await expect(dialog.getByRole("radio", { name: "WebP" })).toBeChecked();
  await dialog.getByRole("button", { name: "Reset" }).click();
  await expect(dialog.getByRole("radio", { name: "JPEG" })).toBeChecked();
});
