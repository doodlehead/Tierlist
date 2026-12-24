import { createContext, domToCanvas } from "modern-screenshot";
import { gameInitials } from "../../utils/igdb";
import styles from "./Tierlist.module.css";

// iOS Safari returns a blank image for canvases above this pixel count.
const maxCanvasPixels = 4096 * 4096;
const maxRedraws = 10;
const layoutWidth = 1100;

export interface ExportSettings {
  format: "jpeg" | "png" | "webp";
  quality: number;
  width: number;
  unranked: boolean;
  // Unranked characters that the filters hide, on boards that leave them out.
  filteredOut: boolean;
  emptyTiers: boolean;
}

export const defaultExport: ExportSettings = {
  format: "jpeg",
  quality: 0.85,
  width: 1.5 * layoutWidth,
  unranked: false,
  filteredOut: false,
  emptyTiers: true,
};

// The unranked characters that a gacha board's filters or name search hide.
const hiddenTiles = '[data-filtered="true"] #unranked > [hidden]';
export const countFilteredOut = (board: HTMLElement | null) =>
  board?.querySelectorAll(hiddenTiles).length ?? 0;

function exportName(
  title: string,
  mediaId: string,
  format: ExportSettings["format"],
) {
  const extension = format === "jpeg" ? "jpg" : format;
  // Keep letters from any script. The limit leaves room for filesystem byte caps.
  const words = title.normalize("NFC").toLowerCase().replace(/['’]/g, "");
  const slug = [...words.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")]
    .slice(0, 60)
    .join("")
    .replace(/^-+|-+$/g, "");
  return `${slug ? `${slug}-tierlist` : `tierlist-${mediaId}`}.${extension}`;
}

// Draws at the largest size. Encoding can then change format, quality and size
// without repeating this slower step.
export async function renderBoard(
  element: HTMLElement,
  {
    unranked,
    filteredOut,
    emptyTiers,
  }: Pick<ExportSettings, "unranked" | "filteredOut" | "emptyTiers">,
) {
  // Lay out a full, uncropped copy so even a phone exports every character.
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-2000px;top:0;pointer-events:none";
  host.inert = true;
  const copy = element.cloneNode(true) as HTMLElement;
  copy.classList.add(styles.print);
  copy.dataset.print = "";
  copy.querySelectorAll("[data-tier-control]").forEach((node) => node.remove());
  const isEmpty = (node: Element) => !node.querySelector("[data-character-id]");
  const pool = copy.querySelector("#unranked");
  const count = copy.querySelector('[data-filtered="true"] [data-count]');
  if (pool && count && !filteredOut) {
    copy.querySelectorAll(hiddenTiles).forEach((tile) => tile.remove());
    count.textContent = String(pool.childElementCount);
  }
  if (pool && unranked && !isEmpty(pool)) pool.removeAttribute("id");
  else pool?.closest("section")?.remove();
  if (!emptyTiers)
    copy.querySelectorAll(`.${styles.rows} > *`).forEach((tier) => {
      if (isEmpty(tier)) tier.remove();
    });
  // Failed requests are shared by URL. Unique URLs give each tile its own initials.
  copy.querySelectorAll("img").forEach((image, index) => {
    if (!image.src.startsWith("data:")) image.src += `#${index}`;
  });
  host.append(copy);
  document.body.append(host);
  try {
    const { offsetWidth: width, offsetHeight: height } = copy;
    const context = await createContext(copy, {
      autoDestruct: true,
      scale: Math.min(2, Math.sqrt(maxCanvasPixels / (width * height))),
      fetch: {
        // One broken portrait should not block the whole download.
        placeholderImage: (image) =>
          gameInitials(image.getAttribute("alt") ?? ""),
      },
      // Safari and Firefox need redraws while images decode. The library does one
      // per image, which takes over 20 seconds for a large cast.
      onCreateForeignObjectSvg: () => {
        context.drawImageCount = Math.min(context.drawImageCount, maxRedraws);
      },
    });
    return await domToCanvas(context);
  } finally {
    host.remove();
  }
}

export async function encodeImage(
  source: HTMLCanvasElement,
  {
    format,
    quality,
    width,
  }: Pick<ExportSettings, "format" | "quality" | "width">,
) {
  let canvas = source;
  if (width < source.width) {
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.round((source.height * width) / source.width);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
  }
  const type = `image/${format}`;
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality),
  );
  // Browsers silently substitute PNG for a type they cannot write.
  if (blob?.type !== type) throw new Error("Image encoding failed");
  return { blob, width: canvas.width, height: canvas.height };
}

export function saveImage(
  blob: Blob,
  title: string,
  mediaId: string,
  format: ExportSettings["format"],
) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = exportName(title, mediaId, format);
  link.click();
  // Some browsers read the blob after the click, so release it later.
  setTimeout(() => URL.revokeObjectURL(link.href), 40_000);
}

export async function exportBoard(
  element: HTMLElement,
  title: string,
  mediaId: string,
) {
  const canvas = await renderBoard(element, defaultExport);
  const { blob } = await encodeImage(canvas, defaultExport);
  saveImage(blob, title, mediaId, defaultExport.format);
}
