import { saveAs } from "file-saver";
import { createContext, domToBlob } from "modern-screenshot";
import { gameInitials } from "../../utils/igdb";
import styles from "./Tierlist.module.css";

// iOS Safari returns a blank image for canvases above this pixel count.
const maxCanvasPixels = 4096 * 4096;
const maxRedraws = 10;

export async function exportBoard(element: HTMLElement, mediaId: string) {
  // Lay out a full, uncropped copy so even a phone exports every character.
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-2000px;top:0;pointer-events:none";
  host.inert = true;
  const copy = element.cloneNode(true) as HTMLElement;
  copy.classList.add(styles.print);
  copy.querySelectorAll("[data-tier-control]").forEach((node) => node.remove());
  copy.querySelector("#unranked")?.removeAttribute("id");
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
    const blob = await domToBlob(context);
    saveAs(blob, `tierlist-${mediaId}.png`);
  } finally {
    host.remove();
  }
}
