import {
  createContext,
  destroyContext,
  domToForeignObjectSvg,
} from "modern-screenshot";
import { gameInitials } from "../../utils/igdb";

// iOS Safari returns a blank image for canvases above this pixel count.
const maxCanvasPixels = 4096 * 4096;
// Safari and Firefox need redraws while images decode.
const maxRedraws = 10;
const redrawInterval = 100;
// How many tiles to draw at once, to the end of a row.
const batchSize = 24;
// Room for badges and shadows that reach outside a tile.
const bleed = 16;
// How many pixels to paint at once.
const bandPixels = 2 ** 21;
// The longest stretch of work before the page gets a turn, in milliseconds.
const workTime = 10;

export interface DrawOptions {
  signal?: AbortSignal;
  // From 0 to 1.
  onProgress?: (progress: number) => void;
}

const wait = (time: number) =>
  new Promise((resolve) => setTimeout(resolve, time));

// Background tabs slow timers down to one a second, but not messages.
const nextTask = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

// Lets the page show what was just pressed. Hidden pages never paint.
export const nextPaint = () =>
  Promise.race([
    new Promise((resolve) => requestAnimationFrame(resolve)).then(nextTask),
    wait(100),
  ]);

// Where the library reads each element's default styles. It adds one itself, but
// doesn't wait for it to load, which only works if nothing else gets a turn.
async function addSandbox() {
  const sandbox = document.createElement("iframe");
  sandbox.style.cssText = "position:fixed;width:0;height:0;visibility:hidden";
  sandbox.srcdoc = "<!DOCTYPE html><title></title><body>";
  const loaded = new Promise((resolve) => {
    sandbox.onload = resolve;
  });
  document.body.append(sandbox);
  await loaded;
  return sandbox;
}

// Copying styles is most of the work, so skip the ones that a still image can do
// without. Variables are already part of the styles that use them, and themes
// keep whole pictures in theirs. Browsers list the last few under another name.
const unusedStyle =
  /^(--|animation|transition|scroll|overscroll|view-t|timeline|cursor|pointer|touch|caret|app-r|user-s|-webkit-(user|tap|app)|page|break|orphans|widows|offset|(min-|max-)?(inline|block)-size)|-(inline|block)(-|$)/;

interface Part {
  image: HTMLImageElement;
  top: number;
  height: number;
}

interface Batch {
  list: HTMLElement;
  tiles: Element[];
  // Inside the board.
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Splits long lists into groups of whole rows.
function findBatches(board: Element) {
  const origin = board.getBoundingClientRect();
  const lists = new Set(
    [...board.querySelectorAll("[data-character-id]")].flatMap(
      ({ parentElement }) => parentElement ?? [],
    ),
  );
  const batches: Batch[] = [];
  for (const list of lists) {
    if (list.childElementCount <= batchSize) continue;
    let batch: Batch | undefined;
    let rowTop: number | undefined;
    for (const tile of list.children) {
      const rect = tile.getBoundingClientRect();
      const top = rect.top - origin.top;
      const bottom = rect.bottom - origin.top;
      if (!batch || (top !== rowTop && batch.tiles.length >= batchSize)) {
        const { left, right } = list.getBoundingClientRect();
        const { paddingLeft, paddingRight } = getComputedStyle(list);
        batch = {
          list,
          tiles: [],
          left: left - origin.left + parseFloat(paddingLeft),
          right: origin.right - right + parseFloat(paddingRight),
          top,
          bottom,
        };
        batches.push(batch);
      }
      rowTop = top;
      batch.tiles.push(tile);
      batch.bottom = Math.max(batch.bottom, bottom);
    }
  }
  return batches;
}

// Draws a board that is laid out in the page. A long list drawn in one go would
// freeze the page for seconds, so its rows are taken off the board and drawn a
// few at a time.
export async function drawBoard(
  board: HTMLElement,
  { signal, onProgress }: DrawOptions,
) {
  const { width, height } = board.getBoundingClientRect();
  const pixels = board.offsetWidth * board.offsetHeight;
  const scale = Math.min(2, Math.sqrt(maxCanvasPixels / pixels));
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const canvasContext = canvas.getContext("2d");
  if (!canvasContext) throw new Error("Canvas unavailable");
  canvasContext.scale(canvas.width / width, canvas.height / height);

  // Work comes in turns, so the page can respond between them.
  let turnEnds = performance.now() + workTime;
  const takeTurns = async () => {
    signal?.throwIfAborted();
    if (performance.now() < turnEnds) return;
    await nextTask();
    signal?.throwIfAborted();
    turnEnds = performance.now() + workTime;
  };

  const context = await createContext(board, {
    includeStyleProperties: [...getComputedStyle(board)].filter(
      (name) => !unusedStyle.test(name),
    ),
    fetch: {
      // One broken portrait should not block the whole download.
      placeholderImage: (image) =>
        gameInitials(image.getAttribute("alt") ?? ""),
    },
    onCloneEachNode: takeTurns,
  });

  // Paints in bands of whole rows, since a themed board is slow to paint too.
  const bandHeight = Math.ceil(bandPixels / canvas.width);
  const paint = async ({ image, top, height: partHeight }: Part) => {
    const ratio = canvas.height / height;
    const end = Math.min(canvas.height, (top + partHeight) * ratio);
    for (
      let y = Math.max(0, Math.floor(top * ratio));
      y < end;
      y += bandHeight
    ) {
      canvasContext.save();
      canvasContext.beginPath();
      canvasContext.rect(0, y / ratio, width, bandHeight / ratio);
      canvasContext.clip();
      canvasContext.drawImage(image, 0, top, width, partHeight);
      canvasContext.restore();
      await nextTask();
      signal?.throwIfAborted();
    }
  };

  const drawn: Part[] = [];
  const drawPart = async (node: HTMLElement, top: number, height: number) => {
    // Sharing one context keeps the fonts and default styles it has gathered.
    context.node = node;
    context.width = width;
    context.height = height;
    context.svgStyleElement = document.createElement("style");
    context.svgDefsElement = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "defs",
    );
    context.svgStyles.clear();
    const svg = await domToForeignObjectSvg(context);
    await takeTurns();
    const markup = new XMLSerializer()
      .serializeToString(svg)
      // XML doesn't allow these.
      // oxlint-disable-next-line no-control-regex
      .replace(/[\0-\x08\v\f\x0E-\x1F\uD800-\uDFFF\uFFFE\uFFFF]/gu, "");
    await takeTurns();
    const image = new Image();
    image.decoding = "sync";
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
    await image.decode();
    const part = { image, top, height };
    await paint(part);
    // Only the browsers that need redraws count their images.
    if (context.drawImageCount) drawn.push(part);
  };

  try {
    context.sandbox = await addSandbox();
    const batches = findBatches(board);
    // An emptied list keeps its place.
    const heights = new Map(
      batches.map(({ list }) => [list, list.getBoundingClientRect().height]),
    );
    for (const [list, height] of heights) {
      list.replaceChildren();
      list.style.boxSizing = "border-box";
      list.style.height = `${height}px`;
    }
    await drawPart(board, 0, height);
    onProgress?.(1 / (batches.length + 1));
    for (const [index, batch] of batches.entries()) {
      const { list, tiles, left, right, top, bottom } = batch;
      // Whole pixels keep every edge where one big drawing would put it.
      const start = Math.floor(top - bleed);
      const rows = document.createElement("div");
      rows.style.cssText = `display:flex;flex:none;flex-wrap:wrap;align-content:flex-start;box-sizing:border-box;width:${width}px;gap:${getComputedStyle(list).gap};padding:${top - start}px ${right}px ${bleed}px ${left}px`;
      rows.append(...tiles);
      list.append(rows);
      await drawPart(rows, start, Math.ceil(bottom + bleed) - start);
      rows.remove();
      onProgress?.((index + 2) / (batches.length + 1));
    }
    const redraws = Math.min(context.drawImageCount, maxRedraws);
    for (let i = 0; i < redraws; i++) {
      await wait(redrawInterval);
      signal?.throwIfAborted();
      canvasContext.clearRect(0, 0, width, height);
      for (const part of drawn) await paint(part);
    }
    return canvas;
  } finally {
    destroyContext(context);
  }
}
