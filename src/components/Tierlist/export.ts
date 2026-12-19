import domtoimage from "dom-to-image";
import { saveAs } from "file-saver";

export async function exportBoard(element: HTMLElement, mediaId: string) {
  // Omit editing controls from the PNG without hiding them on the live board.
  const blob = await domtoimage.toBlob(element, {
    filter: (node) =>
      !(node instanceof Element && node.hasAttribute("data-tier-control")),
  });
  saveAs(blob, `tierlist-${mediaId}.png`);
}
