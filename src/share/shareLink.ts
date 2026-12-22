import type { Board } from "../components/Tierlist/boardReducer";
import { parseCollectionId } from "../utils/animeBoards";
import { parseTitleMediaId, titleMediaId } from "../utils/mediaIds";
import { boardPath, parseTitlePath } from "../utils/paths";

export interface SharedTiers {
  tiers: { name: string; color: string; ids: number[] }[];
  // Only collections list these. A title's cast supplies the rest.
  unranked: number[];
}

export interface ShareLink {
  mediaId: string;
  // Missing when the link is damaged.
  shared?: SharedTiers;
}

// Shared links last forever, so keep reading every version ever written.
// Version 1 is a list of numbers and text, stored as bytes in URL-safe base64:
//   1, tier count, then for each tier: name, red, green, blue, IDs
//   then the unranked IDs
// Text and ID lists start with their length. Numbers use 7 bits per byte, lowest
// first, and the top bit says that another byte follows.
const version = 1;
const maxNameLength = 100;

const clip = (name: string) => [...name].slice(0, maxNameLength).join("");

function encode({ tiers, unranked }: SharedTiers) {
  const bytes: number[] = [];
  const number = (value: number) => {
    for (; value > 127; value = Math.floor(value / 128))
      bytes.push((value % 128) + 128);
    bytes.push(value);
  };
  const list = (ids: number[]) => {
    number(ids.length);
    ids.forEach(number);
  };
  number(version);
  number(tiers.length);
  for (const { name, color, ids } of tiers) {
    const text = new TextEncoder().encode(clip(name));
    number(text.length);
    bytes.push(...text);
    for (const start of [1, 3, 5])
      bytes.push(parseInt(color.slice(start, start + 2), 16));
    list(ids);
  }
  list(unranked);
  return btoa(bytes.map((byte) => String.fromCharCode(byte)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decode(text: string): SharedTiers {
  const bytes = Uint8Array.from(
    atob(text.replace(/-/g, "+").replace(/_/g, "/")),
    (char) => char.charCodeAt(0),
  );
  let position = 0;
  const take = (length: number) => {
    if (position + length > bytes.length) throw new Error("Link cut short");
    position += length;
    return bytes.subarray(position - length, position);
  };
  const number = () => {
    let value = 0;
    for (let unit = 1; ; unit *= 128) {
      const [byte] = take(1);
      value += (byte % 128) * unit;
      if (!Number.isSafeInteger(value)) throw new Error("Number too large");
      if (byte < 128) return value;
    }
  };
  // Each entry takes at least a byte, so a false length soon runs out of link.
  const repeat = <T>(read: () => T) => {
    const items: T[] = [];
    for (let left = number(); left > 0; left--) items.push(read());
    return items;
  };

  if (number() !== version) throw new Error("Unknown version");
  const tiers = repeat(() => {
    const name = new TextDecoder("utf-8", { fatal: true }).decode(
      take(number()),
    );
    if (!name.trim()) throw new Error("Unnamed tier");
    const color = [...take(3)].map((part) =>
      part.toString(16).padStart(2, "0"),
    );
    return {
      name: clip(name),
      color: `#${color.join("")}`,
      ids: repeat(number),
    };
  });
  const unranked = repeat(number);
  const ids = [...tiers.flatMap((tier) => tier.ids), ...unranked];
  if (position !== bytes.length || new Set(ids).size !== ids.length)
    throw new Error("Damaged link");
  return { tiers, unranked };
}

export function shareUrl(mediaId: string, { tiers, unranked }: Board) {
  const isTitle = !!parseTitleMediaId(mediaId);
  const url = new URL(
    isTitle ? boardPath(mediaId) : `/collection/${mediaId}`,
    location.origin,
  );
  // With nothing ranked, share the title itself.
  if (!isTitle || tiers.some(({ items }) => items.length))
    url.searchParams.set(
      "r",
      encode({
        tiers: tiers.map(({ name, color, items }) => ({
          name,
          color,
          ids: items.map(({ id }) => id),
        })),
        unranked: isTitle ? [] : unranked.map(({ id }) => id),
      }),
    );
  return url.href;
}

export function readShareLink({
  pathname,
  search,
}: Location): ShareLink | undefined {
  const text = new URLSearchParams(search).get("r");
  const collectionId = /^\/collection\/([\w-]+)\/?$/.exec(pathname)?.[1];
  const title = parseTitlePath(pathname);
  const mediaId = title
    ? titleMediaId(title.type, title.id)
    : collectionId && parseCollectionId(collectionId)?.mediaId;
  if (!mediaId || (title && text === null)) return undefined;
  try {
    return { mediaId, shared: decode(text ?? "") };
  } catch {
    return { mediaId };
  }
}
