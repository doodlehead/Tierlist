import domtoimage from "dom-to-image";
import { saveAs } from "file-saver";
import styles from "./Tierlist.module.css";

export async function exportBoard(element: HTMLElement, mediaId: string) {
  // Lay out a full, uncropped copy so even a phone exports every character.
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-2000px;top:0;pointer-events:none";
  host.inert = true;
  const copy = element.cloneNode(true) as HTMLElement;
  copy.classList.add(styles.print);
  copy.querySelectorAll("[data-tier-control]").forEach((node) => node.remove());
  copy.querySelector("#unranked")?.removeAttribute("id");
  host.append(copy);
  document.body.append(host);
  try {
    const blob = await domtoimage.toBlob(copy);
    if (!blob) throw new Error("PNG generation failed");
    saveAs(blob, `tierlist-${mediaId}.png`);
  } finally {
    host.remove();
  }
}
