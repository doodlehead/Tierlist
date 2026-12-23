// Takes a screenshot of the current app for the history page:
//   pnpm history:shot <name> [path]
// Without a path it opens the sample ranking that every version is shown with.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { preview } from "vite";

const [name, path] = process.argv.slice(2);
if (!name || !/^[\w-]+$/.test(name)) {
  console.error("Usage: pnpm history:shot <name> [path]");
  process.exit(1);
}

const here = import.meta.dirname;
// Saved the way the June 2020 app did it. Leave it as it is: opening it also
// shows that saves this old still work.
const save = readFileSync(join(here, "save-2020.json"), "utf8");

const server = await preview({
  root: join(here, "../.."),
  preview: { host: "127.0.0.1", port: 4195, strictPort: true },
});
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
    colorScheme: "light",
  });
  const page = await context.newPage();
  await page.addInitScript(
    (data) => localStorage.setItem("anime-5114", data),
    save,
  );
  await page.goto(`http://127.0.0.1:4195${path ?? "/anime/5114"}`);
  if (!path) await page.getByRole("button", { name: "Resume" }).click();
  await page.waitForLoadState("networkidle");
  // Let the last pictures fade in.
  await page.waitForTimeout(800);
  const png = (await page.screenshot()).toString("base64");

  // Chromium writes the WebP, so this needs no image library.
  const webp = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext("2d")?.drawImage(image, 0, 0);
    return canvas.toDataURL("image/webp", 0.8).split(",")[1];
  }, png);
  writeFileSync(join(here, "shots", `${name}.webp`), webp, "base64");
  console.log(`Saved docs/history/shots/${name}.webp`);
} finally {
  await browser.close();
  await server.close();
}
