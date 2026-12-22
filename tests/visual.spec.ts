import { expect } from "@playwright/test";
import { button, openBoard, test, tier } from "./fixtures";

// Compares against images made from an earlier build. See the README.
const phone = { width: 375, height: 810 };
for (const [name, options] of Object.entries({
  light: { colorScheme: "light" },
  dark: { colorScheme: "dark" },
  phone: { colorScheme: "light", viewport: phone, hasTouch: true },
} as const)) {
  test.describe(name, () => {
    test.use(options);

    test("home page", async ({ page }) => {
      await expect(button(page, "Stranger Things")).toBeVisible();
      await expect(page).toHaveScreenshot(`home-${name}.png`, {
        fullPage: true,
      });
    });

    test("board and download options", async ({ page }) => {
      await openBoard(page);
      await button(page, "Quick assign Alice").click();
      await page.getByRole("menuitemradio", { name: "S", exact: true }).click();
      await expect(tier(page, "S").getByAltText("Alice")).toBeVisible();
      await expect(page.getByRole("menu")).toHaveCount(0);
      // Clear hover and focus styles left over from assigning the card.
      await page.mouse.move(0, 0);
      await page.evaluate(() =>
        (document.activeElement as HTMLElement | null)?.blur(),
      );
      await expect(page).toHaveScreenshot(`board-${name}.png`, {
        fullPage: true,
      });

      await button(page, "Download options").click();
      const dialog = page.getByRole("dialog", { name: "Download options" });
      await expect(
        dialog.getByRole("button", { name: "Download", exact: true }),
      ).toBeEnabled();
      await page.mouse.move(0, 0);
      await expect(page).toHaveScreenshot(`download-options-${name}.png`);
    });
  });
}
