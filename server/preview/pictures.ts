import sharp from "sharp";
import { isLogo } from "../../src/utils/wikipedia";

const tileInk = "#103d3c";
const sheet = "#fffefa";
const headers = { "User-Agent": "Mozilla/5.0 (compatible; TierlistMaker)" };

async function crop(source: Buffer, width: number, height: number) {
  const image = sharp(source);
  const { width: from, height: down } = await image.metadata();
  const scale = Math.max(width / from, height / down);
  const full = {
    width: Math.max(width, Math.round(from * scale)),
    height: Math.max(height, Math.round(down * scale)),
  };
  // The same crop as the tiles on the board, which favors faces.
  return image.resize({ ...full, fit: "fill" }).extract({
    left: Math.round((full.width - width) * 0.5),
    top: Math.round((full.height - height) * 0.35),
    width,
    height,
  });
}

// Loads a picture at the size it is drawn, as a JPEG that the renderer can read.
// Returns nothing when it fails, so that a card never waits on one picture.
export async function loadPicture(
  url: string | undefined,
  width: number,
  height: number,
  signal: AbortSignal,
) {
  // Initials come as drawings with text, which need fonts the server lacks.
  if (!url || !/^https?:/.test(url)) return undefined;
  try {
    const response = await fetch(url, { signal, headers });
    if (!response.ok) return undefined;
    const source = Buffer.from(await response.arrayBuffer());
    const logo = isLogo(url);
    const image = logo
      ? sharp(source).resize(width, height, {
          fit: "contain",
          background: sheet,
        })
      : await crop(source, width, height);
    const data = await image
      .flatten({ background: logo ? sheet : tileInk })
      .jpeg({ quality: 90 })
      .toBuffer();
    return `data:image/jpeg;base64,${data.toString("base64")}`;
  } catch {
    return undefined;
  }
}
