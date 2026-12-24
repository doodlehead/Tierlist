import type { IncomingMessage, ServerResponse } from "node:http";
import axios from "axios";
import {
  readShareLink,
  type SharedItem,
  type SharedTiers,
  type ShareLink,
} from "../../src/share/shareLink";
import { parseCollectionId } from "../../src/utils/animeBoards";
import { getSharedCollection } from "../../src/utils/animeTitles";
import { capitalize, type CharacterDragItem } from "../../src/utils/common";
import { getCharacters, getTitleInfo } from "../../src/utils/media";
import { parseTitleMediaId } from "../../src/utils/mediaIds";
import { parseTitlePath } from "../../src/utils/paths";
import { findArticleImages } from "../../src/utils/wikipedia";
import { rankingCard, titleCard, type CardTier } from "./cards";
import { cardHeight, cardWidth } from "./layout";

// Social networks read a page's tags without running it, so every link used to
// look like the first screen. vercel.json sends their crawlers here instead.
// People always get the app itself.

const providerTimeout = 6000;
// Wikipedia refuses requests that don't say what they come from.
axios.defaults.headers.common["User-Agent"] =
  "Mozilla/5.0 (compatible; TierlistMaker)";

const day = 60 * 60 * 24;

type Preview =
  | {
      kind: "title";
      title: string;
      imageUrl?: string;
      // Missing when it couldn't be loaded.
      cast?: CharacterDragItem[];
    }
  | { kind: "ranking"; title: string; tiers: CardTier[]; covers: boolean };

// Tenrai allows 4 requests a second, which a few previews at once can pass.
async function patiently<T>(load: () => Promise<T>) {
  for (let retries = 3; ; retries--) {
    try {
      return await load();
    } catch (error) {
      const busy = axios.isAxiosError(error) && error.response?.status === 429;
      if (!busy || !retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1100));
    }
  }
}

function fillTiers({ tiers }: SharedTiers, items: CharacterDragItem[]) {
  const found = new Map(items.map((item) => [item.id, item]));
  return tiers.map(({ name, color, ids }) => ({
    name,
    color,
    items: ids.flatMap((id) => found.get(id) ?? []),
  }));
}

async function loadRanking(
  { mediaId, shared, custom }: ShareLink,
  signal: AbortSignal,
): Promise<Preview | undefined> {
  if (custom) {
    const articles = custom.tiers.flatMap(({ items }) =>
      items.flatMap(({ article }) => article ?? []),
    );
    // Without pictures, tiles show their names.
    const images = await findArticleImages(articles, signal).catch(() => null);
    const addPicture = (item: SharedItem, index: number) => ({
      ...item,
      id: index,
      imageUrl: item.article && images?.get(item.article),
    });
    return {
      kind: "ranking",
      title: capitalize(custom.title),
      covers: false,
      tiers: custom.tiers.map((tier) => ({
        ...tier,
        items: tier.items.map(addPicture),
      })),
    };
  }
  if (!shared) return undefined;

  const collection = parseCollectionId(mediaId);
  if (collection) {
    const ids = shared.tiers.flatMap((tier) => tier.ids);
    const items = await patiently(() =>
      getSharedCollection(mediaId, ids, signal),
    );
    return {
      kind: "ranking",
      title: collection.title,
      covers: true,
      tiers: fillTiers(shared, items),
    };
  }

  const title = parseTitleMediaId(mediaId);
  if (!title) return undefined;
  const [info, cast] = await Promise.all([
    patiently(() => getTitleInfo(title.type, title.id, signal)),
    patiently(() => getCharacters(title.type, title.id, signal)),
  ]);
  return {
    kind: "ranking",
    title: info.title,
    covers: false,
    tiers: fillTiers(shared, cast),
  };
}

async function loadPreview(url: URL): Promise<Preview | undefined> {
  const signal = AbortSignal.timeout(providerTimeout);
  const link = readShareLink(url);
  if (link) {
    const ranking = await loadRanking(link, signal);
    const ranked =
      ranking?.kind === "ranking" &&
      ranking.tiers.some(({ items }) => items.length);
    if (ranked) return ranking;
  }
  const title = parseTitlePath(url.pathname);
  if (!title) return undefined;
  const [{ title: name, imageUrl }, cast] = await Promise.all([
    patiently(() => getTitleInfo(title.type, title.id, signal)),
    // The name and cover are still worth showing on their own.
    patiently(() => getCharacters(title.type, title.id, signal)).catch(
      () => undefined,
    ),
  ]);
  return { kind: "title", title: name, imageUrl, cast };
}

const listNames = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
    : names[0];

function describe(preview?: Preview) {
  if (!preview)
    return {
      title: "Tierlist Maker: rank any cast into tiers",
      description:
        "Pick a TV show, anime, manga or game and rank its characters. Share the tier list as a link or an image. Free, with no account.",
      alt: "A tier list of characters from shows, anime and games, made with Tierlist Maker",
    };
  const { title } = preview;
  if (preview.kind === "title") {
    const count = preview.cast?.length ?? 0;
    return {
      title: `Rank the characters from ${title}`,
      description: `${
        count > 1 ? `All ${count} characters are` : "The characters are"
      } ready to drag into tiers. Share your tier list as a link or an image. Free, with no account.`,
      alt: `${title}, with its characters ready to rank`,
    };
  }
  const top = preview.tiers.find(({ items }) => items.length);
  const names = top?.items.map(({ name }) => name) ?? [];
  const shown =
    names.length > 4
      ? [...names.slice(0, 3), `${names.length - 3} more`]
      : names;
  const tier = top?.name ?? "";
  return {
    title: `${title}, ranked`,
    description: `${tier.length <= 3 ? `${tier} tier` : `“${tier}”`}: ${listNames(shown)}. See the full tier list, then make your own.`,
    alt: `A tier list of ${title}`,
  };
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

function page(origin: string, url: URL, preview?: Preview) {
  const { title, description, alt } = describe(preview);
  const image = new URL(preview ? "/api/preview" : "/preview.jpg", origin);
  if (preview) {
    image.searchParams.set("image", "1");
    image.searchParams.set("path", url.pathname);
    const ranking = url.searchParams.get("r");
    if (ranking !== null) image.searchParams.set("r", ranking);
  }
  const tags = [
    ["property", "og:type", "website"],
    ["property", "og:site_name", "Tierlist Maker"],
    ["property", "og:url", url.href],
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["property", "og:image", image.href],
    ["property", "og:image:type", "image/jpeg"],
    ["property", "og:image:width", String(cardWidth)],
    ["property", "og:image:height", String(cardHeight)],
    ["property", "og:image:alt", alt],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "description", description],
    // Discord uses this for the edge of its card.
    ["name", "theme-color", "#19dabb"],
  ];
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(title)}</title>
    ${tags
      .map(
        ([key, name, content]) =>
          `<meta ${key}="${name}" content="${escapeHtml(content)}" />`,
      )
      .join("\n    ")}
    <link rel="icon" href="/favicon.ico" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  </head>
  <body>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)}</p>
  </body>
</html>
`;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.writeHead(405).end();
  }
  const host = req.headers.host ?? "localhost";
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  const origin = `${local ? "http" : "https"}://${host}`;
  // Game lookups go through this site's own API. Preview deployments ask
  // production, since theirs needs a login.
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  axios.defaults.baseURL = production ? `https://${production}` : origin;

  const request = new URL(req.url ?? "/", origin);
  // Vercel can pass on either the page's own address or the rewritten one.
  const url = new URL(origin);
  url.pathname = request.searchParams.get("path") ?? request.pathname;
  const ranking = request.searchParams.get("r");
  if (ranking !== null) url.searchParams.set("r", ranking);

  const preview = await loadPreview(url).catch(() => undefined);

  if (!request.searchParams.has("image")) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(page(origin, url, preview));
  }

  try {
    if (!preview) throw new Error("Nothing to draw");
    const card = await (preview.kind === "ranking"
      ? rankingCard(preview.title, preview.tiers, preview.covers)
      : titleCard(preview.title, preview.imageUrl, preview.cast ?? []));
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Content-Length", card.length);
    if (preview.kind === "title" && !preview.cast) {
      res.setHeader("Cache-Control", "no-store");
    } else {
      res.setHeader("Cache-Control", `public, max-age=${day}`);
      res.setHeader(
        "Vercel-CDN-Cache-Control",
        `public, s-maxage=${day}, stale-while-revalidate=${7 * day}`,
      );
    }
    res.end(card);
  } catch {
    // Crawlers keep what they get, so give them the general picture for now.
    res.setHeader("Cache-Control", "no-store");
    res.writeHead(302, { Location: "/preview.jpg" }).end();
  }
}
