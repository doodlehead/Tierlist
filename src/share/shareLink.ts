import type { Board } from "../components/Tierlist/boardReducer";
import { parseCollectionId } from "../utils/animeBoards";
import type { CharacterDragItem } from "../utils/common";
import {
  customMediaId,
  maxItemNameLength,
  parseCustomId,
} from "../utils/customLists";
import { parseTitleMediaId, titleMediaId } from "../utils/mediaIds";
import { boardPath, customListPath, parseTitlePath } from "../utils/paths";

export interface SharedTiers {
  tiers: { name: string; color: string; ids: number[] }[];
  // Only collections list these. A title's cast supplies the rest.
  unranked: number[];
}

// No provider knows a custom list, so its link names every item.
export type SharedItem = Pick<CharacterDragItem, "name" | "article">;
export interface SharedList {
  title: string;
  tiers: { name: string; color: string; items: SharedItem[] }[];
  unranked: SharedItem[];
}

export interface ShareLink {
  mediaId: string;
  custom?: SharedList;
  // Missing when the link is damaged.
  shared?: SharedTiers;
}

// Shared links last forever, so keep reading every version ever written.
// Version 1 is a list of numbers and text, stored as bytes in URL-safe base64:
//   1, tier count, then for each tier: name, red, green, blue, IDs
//   then the unranked IDs
// Text and ID lists start with their length. Numbers use 7 bits per byte, lowest
// first, and the top bit says that another byte follows.
// Version 2 holds a custom list:
//   2, title, kinds, tier count, then for each tier: name, red, green, blue, items
//   then the unranked items
// Kinds are the words in brackets that articles share, such as "dog breed". Each
// item is its name, then where its picture comes from: 0 for none, 1 for the
// article with the same name, 2 for the article that follows, and 3 or more for
// its name with that kind, counting from the first.
const version = 1;
const customVersion = 2;
const maxNameLength = 100;

const clip = (name: string, length = maxNameLength) =>
  [...name].slice(0, length).join("");

function writer() {
  const bytes: number[] = [];
  const number = (value: number) => {
    for (; value > 127; value = Math.floor(value / 128))
      bytes.push((value % 128) + 128);
    bytes.push(value);
  };
  return {
    number,
    text: (value: string) => {
      const text = new TextEncoder().encode(value);
      number(text.length);
      bytes.push(...text);
    },
    color: (color: string) => {
      for (const start of [1, 3, 5])
        bytes.push(parseInt(color.slice(start, start + 2), 16));
    },
    list: <T>(items: T[], write: (item: T) => void) => {
      number(items.length);
      items.forEach(write);
    },
    finish: () =>
      btoa(bytes.map((byte) => String.fromCharCode(byte)).join(""))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, ""),
  };
}

function encode({ tiers, unranked }: SharedTiers) {
  const link = writer();
  link.number(version);
  link.list(tiers, ({ name, color, ids }) => {
    link.text(clip(name));
    link.color(color);
    link.list(ids, link.number);
  });
  link.list(unranked, link.number);
  return link.finish();
}

const articleKind = ({ name, article }: SharedItem) =>
  article?.startsWith(`${name} (`) && article.endsWith(")")
    ? article.slice(name.length + 2, -1)
    : undefined;

function encodeCustom({ title, tiers, unranked }: SharedList) {
  const link = writer();
  const items = [...tiers.flatMap((tier) => tier.items), ...unranked];
  const kinds = [...new Set(items.flatMap((item) => articleKind(item) ?? []))];
  const writeItem = (item: SharedItem) => {
    const { article } = item;
    const name = clip(item.name, maxItemNameLength);
    const kind = articleKind(item);
    link.text(name);
    if (!article) link.number(0);
    else if (article === name) link.number(1);
    else if (kind) link.number(3 + kinds.indexOf(kind));
    else {
      link.number(2);
      link.text(article);
    }
  };
  link.number(customVersion);
  link.text(clip(title));
  link.list(kinds, link.text);
  link.list(tiers, ({ name, color, items }) => {
    link.text(clip(name));
    link.color(color);
    link.list(items, writeItem);
  });
  link.list(unranked, writeItem);
  return link.finish();
}

function reader(text: string) {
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

  return {
    number,
    repeat,
    text: () => {
      const value = new TextDecoder("utf-8", { fatal: true }).decode(
        take(number()),
      );
      if (!value.trim()) throw new Error("Missing text");
      return value;
    },
    color: () =>
      `#${[...take(3)].map((part) => part.toString(16).padStart(2, "0")).join("")}`,
    finish: () => {
      if (position !== bytes.length) throw new Error("Damaged link");
    },
  };
}

function decode(text: string): SharedTiers {
  const link = reader(text);
  if (link.number() !== version) throw new Error("Unknown version");
  const tiers = link.repeat(() => ({
    name: clip(link.text()),
    color: link.color(),
    ids: link.repeat(link.number),
  }));
  const unranked = link.repeat(link.number);
  link.finish();
  const ids = [...tiers.flatMap((tier) => tier.ids), ...unranked];
  if (new Set(ids).size !== ids.length) throw new Error("Damaged link");
  return { tiers, unranked };
}

function decodeCustom(text: string): SharedList {
  const link = reader(text);
  if (link.number() !== customVersion) throw new Error("Unknown version");
  const title = clip(link.text());
  const kinds = link.repeat(link.text);
  const readItem = (): SharedItem => {
    const name = link.text();
    const source = link.number();
    if (source === 0) return { name };
    if (source === 1) return { name, article: name };
    if (source === 2) return { name, article: link.text() };
    const kind = kinds[source - 3];
    if (!kind) throw new Error("Damaged link");
    return { name, article: `${name} (${kind})` };
  };
  const tiers = link.repeat(() => ({
    name: clip(link.text()),
    color: link.color(),
    items: link.repeat(readItem),
  }));
  const unranked = link.repeat(readItem);
  link.finish();
  return { title, tiers, unranked };
}

export function shareUrl(
  mediaId: string,
  title: string,
  { tiers, unranked }: Board,
) {
  if (parseCustomId(mediaId)) {
    const url = new URL(customListPath, location.origin);
    url.searchParams.set("r", encodeCustom({ title, tiers, unranked }));
    return url.href;
  }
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
}: Pick<Location, "pathname" | "search">): ShareLink | undefined {
  const text = new URLSearchParams(search).get("r");
  if (text !== null && pathname.replace(/\/$/, "") === customListPath) {
    try {
      const custom = decodeCustom(text);
      return { mediaId: customMediaId(custom.title), custom };
    } catch {
      return { mediaId: "" };
    }
  }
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
