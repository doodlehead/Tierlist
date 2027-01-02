// Draws the pictures in the README from the live app:
//   pnpm readme:images              # every picture
//   pnpm readme:images hero phones  # or only some
// Another copy of the app works too, for example while changing the design:
//   SITE=http://localhost:5173 pnpm readme:images hero
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";

const root = join(import.meta.dirname, "..");
const site = process.env.SITE ?? "https://tierlist-fawn.vercel.app";
const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];
type Shots = Record<Scheme, Buffer>;
interface Frame {
  image: Buffer;
  delay: number;
}

// The widest that GitHub shows a README.
const width = 838;
const line: Record<Scheme, string> = { light: "#bfccc0", dark: "#3b5351" };

const file = (name: string, scheme: Scheme) =>
  join(root, "images/README", `${name}-${scheme}.webp`);
const dataUrl = (image: Buffer) =>
  `data:image/png;base64,${image.toString("base64")}`;

async function open(
  browser: Browser,
  path: string,
  size: { width: number; height: number },
  options: { scale?: number; scheme?: Scheme; touch?: boolean } = {},
) {
  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: options.scale ?? 1.6,
    colorScheme: options.scheme ?? "light",
    reducedMotion: "reduce",
    hasTouch: options.touch,
    isMobile: options.touch,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  // Taking pictures shouldn't count as a visit.
  await page.route(/\/relay|posthog|_vercel/, (route) => route.abort());
  await page.goto(site + path);
  return page;
}

const tray = (page: Page) =>
  page
    .locator('[data-ui="tray"]')
    .getByRole("button", { name: /^Quick assign/ });
const tile = (page: Page, name: string) =>
  page.getByRole("button", { name: `Quick assign ${name}`, exact: true });

async function assign(page: Page, name: string | undefined, tier: string) {
  await (name ? tile(page, name) : tray(page).first()).click();
  const menu = page.getByRole("menu");
  await menu.getByRole("menuitemradio", { name: tier, exact: true }).click();
  await menu.waitFor({ state: "hidden" });
}

// Ranks the first characters in the tray, a number for each tier.
async function rankFirst(page: Page, counts: number[]) {
  await tray(page).first().waitFor();
  for (const [index, count] of counts.entries())
    for (let i = 0; i < count; i++)
      await assign(page, undefined, "SABCD"[index]);
}

async function rankAll(page: Page, ranks: [string, string][]) {
  await tray(page).first().waitFor();
  for (const [name, tier] of ranks) await assign(page, name, tier);
}

// The first three are dragged, so they have to be in view.
const gameOfThrones: [string, string][] = [
  ["Tyrion Lannister", "S"],
  ["Jon Snow", "A"],
  ["Sansa Stark", "B"],
  ["Arya Stark", "S"],
  ["Ser Jaime Lannister", "A"],
  ["Daenerys Targaryen", "S"],
  ["Lord Varys", "B"],
  ["Sandor Clegane", "A"],
  ["Brienne of Tarth", "S"],
  ["Samwell Tarly", "B"],
  ["Davos Seaworth", "A"],
  ["Bronn", "B"],
  ["Bran Stark", "C"],
  ["Theon Greyjoy", "C"],
];

const breakingBad: [string, string][] = [
  ["Jesse Pinkman", "S"],
  ["Saul Goodman", "S"],
  ["Walter White", "S"],
  ["Gustavo 'Gus' Fring", "A"],
  ["Hank Schrader", "A"],
  ["Skyler White", "B"],
];

// Waits for the pictures in view. One that never loads isn't worth failing for.
async function pictured(page: Page, timeout = 4000) {
  await page
    .waitForFunction(
      () =>
        [...document.images].every((image) => {
          const { top, bottom } = image.getBoundingClientRect();
          const seen = bottom > 0 && top < innerHeight;
          return !seen || (image.complete && image.naturalWidth > 0);
        }),
      undefined,
      { timeout },
    )
    .catch(() => {});
}

async function settle(page: Page, top = 0) {
  await page.evaluate((y) => {
    (document.activeElement as HTMLElement | null)?.blur();
    scrollTo({ top: y, behavior: "instant" });
  }, top);
  await page.mouse.move(1, 1);
  await page.waitForLoadState("networkidle");
  await pictured(page);
}

async function bothSchemes(
  page: Page,
  take = () => page.screenshot(),
): Promise<Shots> {
  const shots = {} as Shots;
  for (const colorScheme of schemes) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.waitForTimeout(700);
    shots[colorScheme] = await take();
  }
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  return shots;
}

// Rounds the corners and draws a thin outline. Pictures that sit beside each
// other bring their own gap.
async function frame(image: Buffer, scheme: Scheme, shown = width, gap = 0) {
  const { width: w, height: h } = await sharp(image).metadata();
  const unit = w / (shown - gap * 2);
  const box = `x="${unit / 2}" y="${unit / 2}" width="${w - unit}" height="${h - unit}" rx="${10 * unit}"`;
  const svg = (shape: string) =>
    Buffer.from(`<svg width="${w}" height="${h}">${shape}</svg>`);
  const cut = await sharp(image)
    .composite([
      { input: svg(`<rect ${box}/>`), blend: "dest-in" },
      {
        input: svg(
          `<rect ${box} fill="none" stroke="${line[scheme]}" stroke-width="${unit}"/>`,
        ),
      },
    ])
    .png({ compressionLevel: 1 })
    .toBuffer();
  const pad = Math.round(gap * unit);
  return pad
    ? sharp(cut)
        .extend({
          top: pad,
          bottom: pad,
          left: pad,
          right: pad,
          background: "#0000",
        })
        .png({ compressionLevel: 1 })
        .toBuffer()
    : cut;
}

async function save(name: string, shots: Shots, shown = width, gap = 0) {
  await Promise.all(
    schemes.map(async (scheme) => {
      const image = await frame(shots[scheme], scheme, shown, gap);
      await sharp(image)
        .webp({ quality: 86, effort: 5 })
        .toFile(file(name, scheme));
    }),
  );
}

// Starts on the last frame, so the first look isn't empty. Also saves it on its
// own, for people who turn animations off.
async function animate(name: string, scheme: Scheme, frames: Frame[]) {
  const last = frames.pop();
  if (!last) return;
  frames.unshift({ ...last, delay: 1900 });
  const images = await Promise.all(
    frames.map(({ image }) => frame(image, scheme)),
  );
  await sharp(images[0])
    .webp({ quality: 86 })
    .toFile(file(`${name}-still`, scheme));
  const info = await sharp(images, { join: { animated: true } })
    .webp({
      quality: 78,
      effort: 3,
      loop: 0,
      delay: frames.map(({ delay }) => delay),
    })
    .toFile(file(name, scheme));
  const seconds = frames.reduce((sum, { delay }) => sum + delay, 0) / 1000;
  console.log(
    `${name} ${scheme}: ${frames.length} frames, ${seconds.toFixed(1)} s, ${(info.size / 1e6).toFixed(1)} MB`,
  );
}

const font = (family: string, name: string) =>
  `@font-face { font-family: "${family}"; font-weight: 100 1000; src: url(data:font/woff2;base64,${readFileSync(join(root, "public/fonts", name), "base64")}) }`;
const css = `
  ${font("DM Sans", "dmsans.woff2")}
  ${font("Fraunces", "fraunces.woff2")}
  * { box-sizing: border-box; margin: 0 }
  html, body { background: none }
  body { --line: ${line.light}; --ink: #103d3c; --hint: #49645e; --page: #f6f6ec; width: ${width}px; color: var(--ink); font: 700 16px "DM Sans", sans-serif }
  body.dark { --line: ${line.dark}; --ink: #f2f6ec; --hint: #a9bdb4; --page: #101c1d }
  img { display: block; width: 100% }
`;

// For pictures made of several parts.
async function compose(
  browser: Browser,
  name: string,
  html: (scheme: Scheme) => string,
) {
  await Promise.all(
    schemes.map(async (scheme) => {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        deviceScaleFactor: 2,
      });
      await page.setContent(
        `<style>${css}</style><body class="${scheme}">${html(scheme)}</body>`,
      );
      await page.evaluate(() => document.fonts.ready);
      const image = await page
        .locator("body > *")
        .first()
        .screenshot({ omitBackground: true });
      await page.close();
      await sharp(image)
        .webp({ quality: 86, effort: 5 })
        .toFile(file(name, scheme));
    }),
  );
}

// Screenshots leave out the pointer and the portrait being dragged, so this
// draws both where the browser would.
async function movePointer(
  page: Page,
  [x, y]: number[],
  carry: boolean | string = false,
) {
  await page.evaluate(
    ({ x, y, carry }) => {
      let pointer = document.getElementById("pointer");
      if (!pointer) {
        pointer = document.createElement("div");
        pointer.id = "pointer";
        pointer.style.cssText =
          "position:fixed;z-index:99999;pointer-events:none;left:0;top:0";
        pointer.innerHTML =
          '<svg width="30" height="34" viewBox="0 0 24 27" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 2px 3px #0006)"><path d="M3 2v19l5-4.600 3.400 7.600 3.600-1.600L11.700 15H19z" fill="#111" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/></svg>';
        document.body.append(pointer);
      }
      pointer.style.transform = `translate(${x}px,${y}px)`;
      if (typeof carry === "string") {
        const source = [...document.querySelectorAll('[data-ui="tile"]')].find(
          (item) => item.getAttribute("aria-label") === carry,
        );
        if (!source) throw new Error(`No ${carry}`);
        const box = source.getBoundingClientRect();
        const ghost = source.cloneNode(true) as HTMLElement;
        ghost.dataset.ghost = "";
        ghost.style.cssText = `position:absolute;left:${box.x - x}px;top:${box.y - y}px;width:${box.width}px;height:${box.height}px;margin:0;opacity:.9;rotate:-3deg;box-shadow:0 12px 22px #0007`;
        pointer.prepend(ghost);
      } else if (!carry) pointer.querySelector("[data-ghost]")?.remove();
    },
    { x, y, carry },
  );
}

// A page being filmed, with a pointer that glides.
function film(page: Page, start: number[]) {
  const frames: Frame[] = [];
  let at = start;
  const take = async (delay: number) =>
    void frames.push({ image: await page.screenshot(), delay });
  const glide = async (to: number[], steps: number, carry = false) => {
    const from = at;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const eased = t * t * (3 - 2 * t);
      at = from.map((value, axis) => value + (to[axis] - value) * eased);
      await page.mouse.move(at[0], at[1]);
      await movePointer(page, at, carry);
      await take(45);
    }
  };
  const middle = async (target: ReturnType<typeof tile>) => {
    const box = await target.boundingBox();
    if (!box) throw new Error("Nothing to point at");
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const type = async (field: ReturnType<typeof tile>, text: string) => {
    for (const letter of text) {
      await field.press(letter === " " ? "Space" : letter);
      await take(50);
    }
  };
  const point = (carry?: string) => movePointer(page, at, carry);
  const hidePointer = () =>
    page.evaluate(() => document.getElementById("pointer")?.remove());
  return { frames, take, glide, middle, type, point, hidePointer };
}

const filmSize = { width: 1000, height: 690 };
// Scrolls the masthead away, which leaves room for four tiers.
const boardTop = 112;

// Plays the main action, from a search to a ranked cast.
async function hero(browser: Browser) {
  await Promise.all(
    schemes.map(async (scheme) => {
      const page = await open(browser, "/", filmSize, { scheme, scale: 1.35 });
      const { frames, take, glide, middle, type, point, hidePointer } = film(
        page,
        [640, 590],
      );
      const field = page.getByPlaceholder("Search for TV shows");
      await field.waitFor();
      await page.waitForLoadState("networkidle");
      await point();
      await take(350);
      await glide(await middle(field), 7);
      await field.click();
      await type(field, "game of thrones");
      await field.press("Enter");
      await page.getByText(/^Results for/).waitFor();
      const result = page
        .getByRole("button", { name: /^Game of Thrones/ })
        .first();
      await result.waitFor();
      await page.waitForLoadState("networkidle");
      await take(450);
      await glide(await middle(result), 7);
      await take(150);
      await result.click();
      await tray(page).first().waitFor();
      await settle(page, boardTop);
      await point();
      // Let the board finish fading in.
      await page.waitForTimeout(900);
      await take(700);

      for (const [name, tier] of gameOfThrones.slice(0, 3)) {
        await glide(await middle(tile(page, name)), 6);
        await point(`Quick assign ${name}`);
        await page.mouse.down();
        const label = await middle(
          page.getByRole("button", { name: `Rename tier ${tier}` }),
        );
        await glide([label[0] + 92, label[1]], 9, true);
        await page.mouse.up();
        await point();
        await page.waitForTimeout(200);
        await page
          .getByRole("group", { name: `Tier ${tier}` })
          .getByRole("button", { name: `Quick assign ${name}` })
          .waitFor();
        await take(160);
      }
      // The rest go faster than anyone could drag them.
      await hidePointer();
      for (const [name, tier] of gameOfThrones.slice(3)) {
        await assign(page, name, tier);
        await settle(page, boardTop);
        await take(110);
      }
      await page.context().close();
      await animate("hero", scheme, frames);
    }),
  );
}

// Downloads a ranking the way anyone would.
async function finished(browser: Browser) {
  const page = await open(browser, "/tv/82", { width: 1280, height: 900 });
  await rankAll(page, [
    ...gameOfThrones,
    ["Tormund Giantsbane", "A"],
    ["Missandei", "B"],
    ["Melisandre", "C"],
    ['Petyr "Littlefinger" Baelish', "C"],
    ["Prince Joffrey Baratheon", "D"],
    ["Ramsay Snow", "D"],
  ]);
  await settle(page);
  const download = page.waitForEvent("download", { timeout: 30_000 });
  await page.getByRole("button", { name: "Download image" }).click();
  await (await download).saveAs(join(root, "images/README/finished.jpg"));
  await page.context().close();
}

const openAnything = async (page: Page) => {
  await page.getByText("Anything", { exact: true }).click();
  return page.getByLabel("Category to rank");
};

// Shows a list being written. It plays back one real answer, a few names for
// each frame, so both versions match and the AI is only asked once.
async function anything(browser: Browser) {
  const category = "Dog breeds";
  const answer = await fetch(
    `${site}/api/items?${new URLSearchParams({ q: category }).toString()}`,
  );
  if (!answer.ok) throw new Error(`No list: ${answer.status}`);
  const lines = (await answer.text()).split(/(?<=\n)/);
  await Promise.all(
    schemes.map(async (scheme) => {
      // Taller, so the list has room to fill up.
      const size = { ...filmSize, height: 790 };
      const page = await open(browser, "/", size, { scheme, scale: 1.35 });
      await page.evaluate((lines) => {
        const original = window.fetch;
        window.fetch = (input, init) => {
          const url = input instanceof Request ? input.url : String(input);
          if (!url.includes("/api/items")) return original(input, init);
          const waiting = [...lines];
          const body = new ReadableStream<Uint8Array>({
            start(controller) {
              Object.assign(window, {
                sendNames: (count: number) => {
                  for (const text of waiting.splice(0, count))
                    controller.enqueue(new TextEncoder().encode(text));
                  if (!waiting.length) controller.close();
                  return waiting.length;
                },
              });
            },
          });
          return Promise.resolve(new Response(body));
        };
      }, lines);
      const send = (count: number) =>
        page.evaluate(
          (count) =>
            (
              window as unknown as { sendNames: (count: number) => number }
            ).sendNames(count),
          count,
        );
      const { frames, take, glide, middle, type, point, hidePointer } = film(
        page,
        [690, 590],
      );
      const field = await openAnything(page);
      await field.waitFor();
      await settle(page);
      await point();
      await take(500);
      await glide(await middle(field), 6);
      await field.click();
      await type(field, category.toLowerCase());
      const button = page.getByRole("button", { name: "Make list" });
      await glide(await middle(button), 6);
      await take(120);
      await button.click();
      await page.getByRole("button", { name: "Cancel" }).waitFor();
      await page.waitForTimeout(250);
      await take(300);
      // The last line is the whole list, which opens the board.
      for (let left = lines.length; left > 1;) {
        left = await send(Math.min(2, left - 1));
        await page.waitForTimeout(350);
        await pictured(page, 600);
        await take(95);
      }
      await page.waitForLoadState("networkidle");
      await pictured(page);
      await page.waitForTimeout(500);
      await take(1100);
      await hidePointer();
      await send(1);
      await tray(page).first().waitFor();
      await settle(page, boardTop);
      await page.waitForTimeout(900);
      await take(700);
      for (const tier of "SASBASCBASBA") {
        await assign(page, undefined, tier);
        await settle(page, boardTop);
        await take(110);
      }
      await page.context().close();
      await animate("anything", scheme, frames);
    }),
  );
}

// What half of the README's width leaves for a picture.
const half = 410;
const gap = 5;

// More categories, to show how far it goes.
async function ideas(browser: Browser) {
  const categories: [string, number[]][] = [
    ["Fast food chains", [4, 5, 4, 3]],
    ["Planets", [2, 3, 2, 1]],
    ["Breakfast foods", [4, 5, 4, 3]],
    ["Excuses for being late", [3, 4, 3, 2]],
  ];
  await Promise.all(
    categories.map(async ([category, counts], index) => {
      const page = await open(browser, "/", { width: 1060, height: 720 });
      await (await openAnything(page)).fill(category);
      await page.getByRole("button", { name: "Make list" }).click();
      await tray(page).first().waitFor({ timeout: 30_000 });
      await rankFirst(page, counts);
      await settle(page, boardTop);
      const shots = await bothSchemes(page);
      await page.context().close();
      await save(`idea-${index + 1}`, shots, half, gap);
    }),
  );
}

// Cuts the theme switch out of the page.
async function cutSwitch(page: Page) {
  const style = await page.addStyleTag({
    content: `html, body { background: none !important }
      body * { visibility: hidden !important }
      .themeSwitch, .themeSwitch * { visibility: visible !important; filter: none !important; box-shadow: none !important }`,
  });
  const shots = await bothSchemes(page, () =>
    page.getByRole("switch").first().screenshot({ omitBackground: true }),
  );
  await style.evaluate((node) => (node as HTMLElement).remove());
  return shots;
}

// One board, half of it with its theme on, under the switch that does it.
async function theme(browser: Browser) {
  const size = { width: 1280, height: 920 };
  const page = await open(browser, "/gacha/5", size, { scale: 2 });
  await rankFirst(page, [7, 7, 6, 5]);
  const top = async () =>
    (await page.getByRole("group", { name: "Tier S" }).boundingBox())?.y ?? 0;
  await settle(page);
  const offTop = await top();
  const off = await bothSchemes(page);
  const offSwitch = await cutSwitch(page);
  await page.getByRole("switch").first().click();
  await page.waitForTimeout(2500);
  await settle(page);
  // The theme moves the rows a little, so line them up again.
  const shift = (await top()) - offTop;
  const on = await bothSchemes(page);
  const onSwitch = await cutSwitch(page);
  await page.context().close();
  const zoom = width / size.width;
  const masthead = 92 * zoom;
  const side = (word: string, image: Buffer, detail: string) =>
    `<div style="flex:1;display:flex;align-items:center;justify-content:center;gap:20px;${detail}">
      <b style="font:700 46px Fraunces;letter-spacing:-.04em">${word}</b>
      <img src="${dataUrl(image)}" style="width:270px">
    </div>`;
  await compose(
    browser,
    "theme",
    (scheme) => `<div>
      <div style="display:flex;align-items:center;height:104px;padding-bottom:12px">
        ${side("Off", offSwitch[scheme], "color:var(--hint)")}
        <svg width="34" height="24" viewBox="0 0 34 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h29M22 3l9 9-9 9"/></svg>
        ${side("On", onSwitch[scheme], "")}
      </div>
      <div style="position:relative;height:590px;overflow:hidden;border-radius:10px;background:var(--page)">
        <img src="${dataUrl(off[scheme])}" style="position:absolute;top:${shift * zoom}px;clip-path:inset(${masthead}px 0 0)">
        <img src="${dataUrl(off[scheme])}" style="position:absolute;clip-path:inset(0 0 calc(100% - ${masthead}px))">
        <div style="position:absolute;inset:0;clip-path:polygon(54% 0,100% 0,100% 100%,40% 100%)"><img src="${dataUrl(on[scheme])}"></div>
        <svg style="position:absolute;inset:0;width:100%;height:100%" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M54 0 40 100" stroke="#fff" stroke-width="6" vector-effect="non-scaling-stroke"/></svg>
        <div style="position:absolute;inset:0;border:1px solid var(--line);border-radius:10px"></div>
      </div>
    </div>`,
  );
}

// Every game's board with its theme on, by the IDs in src/utils/gacha.ts.
async function games(browser: Browser) {
  const queue = Array.from({ length: 8 }, (_, index) => index + 1).values();
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const id of queue) {
        const size = { width: 1180, height: 800 };
        const page = await open(browser, `/gacha/${id}`, size);
        await rankFirst(page, [6, 5, 4, 3]);
        await page.getByRole("switch").first().click();
        await page.waitForTimeout(2500);
        await settle(page);
        const shots = await bothSchemes(page);
        await page.context().close();
        await save(`game-${id}`, shots, half, gap);
      }
    }),
  );
}

async function seasons(browser: Browser) {
  const size = { width: 1200, height: 1000 };
  const page = await open(browser, "/", size);
  await page.getByText("Anime titles", { exact: true }).click();
  await page.getByRole("button", { name: /By season/ }).click();
  const heading = page.getByRole("heading", { name: "Pick a season" });
  await heading.waitFor();
  // A finished year has full seasons. The README names it too.
  await page.getByLabel("Year", { exact: true }).selectOption("2026");
  await page.getByRole("button", { name: /^Fall/ }).first().click();
  await page.waitForLoadState("networkidle");
  // Hovering fans out the smaller covers.
  await page
    .getByRole("button", { name: "Show preview for Fall 2026" })
    .hover({ timeout: 30_000 });
  await page.waitForTimeout(1200);
  const y = (await heading.boundingBox())?.y ?? 0;
  const end = await page
    .getByRole("button", { name: "Start ranking" })
    .boundingBox();
  const height = (end ? end.y + end.height : y + 480) - y + 56;
  const shots = await bothSchemes(page, () =>
    page.screenshot({ clip: { x: 60, y: y - 28, width: 1080, height } }),
  );
  await page.context().close();
  await save("seasons", shots);
}

async function quickAssign(browser: Browser) {
  const page = await open(browser, "/tv/82", filmSize, { scale: 1.7 });
  await rankAll(page, gameOfThrones);
  await settle(page, boardTop);
  await tray(page).first().focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menu").waitFor();
  const shots = await bothSchemes(page);
  await page.context().close();
  await save("quick-assign", shots);
}

async function phones(browser: Browser) {
  const size = { width: 390, height: 800 };
  const options = { touch: true, scale: 2 };
  const show = async (menu: boolean) => {
    const page = await open(browser, "/tv/169", size, options);
    await rankAll(page, breakingBad);
    await settle(page, 120);
    if (menu) {
      await tray(page).first().tap();
      await page.getByRole("menu").waitFor();
    }
    const shots = await bothSchemes(page);
    await page.context().close();
    return shots;
  };
  const themed = async () => {
    const page = await open(browser, "/gacha/5", size, options);
    await rankFirst(page, [4, 3, 2]);
    await page.getByRole("switch").first().click();
    await page.waitForTimeout(2500);
    await settle(page, 60);
    const shots = await bothSchemes(page);
    await page.context().close();
    return shots;
  };
  const all = await Promise.all([show(false), show(true), themed()]);
  await compose(
    browser,
    "phones",
    (scheme) =>
      `<div style="display:flex;justify-content:space-between;padding:4px">${all
        .map(
          (shots) =>
            `<div style="width:262px;border:7px solid #0b2221;border-radius:32px;overflow:hidden;box-shadow:0 0 0 1px var(--line)"><img src="${dataUrl(shots[scheme])}"></div>`,
        )
        .join("")}</div>`,
  );
}

const pictures = {
  hero,
  finished,
  anything,
  ideas,
  theme,
  games,
  seasons,
  quickAssign,
  phones,
};
const isPicture = (name: string): name is keyof typeof pictures =>
  name in pictures;

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !isPicture(name));
if (unknown.length) {
  console.error(
    `No ${unknown.join(", ")}. Choose from ${Object.keys(pictures).join(", ")}.`,
  );
  process.exit(1);
}
const chosen = (asked.length ? asked : Object.keys(pictures)).filter(isPicture);

const browser = await chromium.launch();
try {
  const results = await Promise.allSettled(
    chosen.map((name) => pictures[name](browser)),
  );
  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") console.log(`Drew ${chosen[index]}`);
    else {
      console.error(`Could not draw ${chosen[index]}:`, result.reason);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
