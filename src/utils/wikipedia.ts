import axios from "axios";
import * as z from "zod/mini";

// Wikipedia accepts this many titles in one request. Asking for them one at a
// time soon hits its rate limit.
const batchSize = 50;
const day = 60 * 60 * 24;

const renames = z.optional(
  z.array(z.object({ from: z.string(), to: z.string() })),
);
const response = z.object({
  query: z.optional(
    z.object({
      normalized: renames,
      redirects: renames,
      pages: z.optional(
        z.array(
          z.object({
            title: z.string(),
            thumbnail: z.optional(z.object({ source: z.string() })),
            pageprops: z.optional(z.object({ disambiguation: z.any() })),
          }),
        ),
      ),
    }),
  ),
});

// The article only lists things that share its name.
const ambiguous = Symbol("ambiguous");
type Image = string | typeof ambiguous | undefined;

export interface Picture {
  // The article title that led to the picture.
  article: string;
  imageUrl: string;
}

async function fetchBatch(titles: string[], signal?: AbortSignal) {
  const { data } = await axios.get<unknown>(
    "https://en.wikipedia.org/w/api.php",
    {
      params: {
        action: "query",
        format: "json",
        formatversion: 2,
        origin: "*",
        redirects: 1,
        prop: "pageimages|pageprops",
        piprop: "thumbnail",
        pithumbsize: 250,
        pilimit: batchSize,
        // Logos and album covers are rarely under a free licence.
        pilicense: "any",
        ppprop: "disambiguation",
        maxage: day,
        smaxage: day,
        titles: titles.join("|"),
      },
      signal,
      // A list is still useful without pictures, so don't hold it up.
      timeout: 2500,
    },
  );
  const { normalized, redirects, pages } = response.parse(data).query ?? {};
  const follow = (title: string) => {
    const name = normalized?.find(({ from }) => from === title)?.to ?? title;
    return redirects?.find(({ from }) => from === name)?.to ?? name;
  };
  const images = new Map(
    pages?.map(({ title, thumbnail, pageprops }): [string, Image] => [
      title,
      // The address ends with tracking tags.
      pageprops ? ambiguous : thumbnail?.source.split("?")[0],
    ]),
  );
  return titles.map((title): [string, Image] => [
    title,
    images.get(follow(title)),
  ]);
}

async function fetchImages(titles: string[], signal?: AbortSignal) {
  // These characters can't appear in a title, and would spoil the whole batch.
  const valid = [...new Set(titles)].filter(
    (title) => title && !/[#<>[\]{}|]/.test(title),
  );
  const batches = Array.from(
    { length: Math.ceil(valid.length / batchSize) },
    (_, index) => valid.slice(index * batchSize, (index + 1) * batchSize),
  );
  const found = await Promise.all(
    batches.map((batch) => fetchBatch(batch, signal)),
  );
  return new Map(found.flat());
}

// Finds pictures for articles that are already known.
export async function findArticleImages(
  articles: string[],
  signal?: AbortSignal,
) {
  const images = await fetchImages(articles, signal);
  return new Map(
    articles.map((article) => {
      const image = images.get(article);
      return [article, typeof image === "string" ? image : undefined];
    }),
  );
}

// Wikipedia keeps logos as vector drawings. Cropping one can cut off its name.
export const isLogo = (url: string) => /wikimedia\.org\/.+\.svg\//i.test(url);

// Finds a picture for each name. `kinds` says what the names are, so that Boxer
// in a list of dog breeds tries "Boxer (dog breed)" before "Boxer".
export function pictureFinder(kinds: string[], signal?: AbortSignal) {
  const lastWord = (kind: string) => kind.slice(kind.lastIndexOf(" ") + 1);
  const options = [...new Set(kinds.flatMap((kind) => [kind, lastWord(kind)]))];
  const pictures = new Map<string, Picture>();
  let asked = 0;

  const search = async (wanted: string[], kinds: string[], plain: boolean) => {
    const qualified = (name: string) =>
      kinds.map((kind) => `${name} (${kind})`);
    const images = await fetchImages(
      wanted.flatMap((name) => [...qualified(name), ...(plain ? [name] : [])]),
      signal,
    );
    for (const name of wanted) {
      const titles = qualified(name);
      // When even "Red (album)" could mean several things, "Red" is not the one.
      if (plain && !titles.some((title) => images.get(title) === ambiguous))
        titles.push(name);
      for (const article of titles) {
        const imageUrl = images.get(article);
        if (typeof imageUrl !== "string") continue;
        pictures.set(name, { article, imageUrl });
        break;
      }
    }
  };

  // Long lists try fewer titles, to stay clear of the rate limit.
  let early = 2;
  return {
    pictures,
    find(names: string[]) {
      asked += names.length;
      if (asked > 80) early = 1;
      return search(names, options.slice(0, early), true);
    },
    // Tries the less likely titles for names that still have no picture.
    async retry(names: string[]) {
      const missing = names.filter((name) => !pictures.has(name));
      const late = options.slice(early);
      if (!missing.length || !late.length) return;
      // Keep what the first search found when this one fails.
      await search(missing, late, false).catch(() => {});
    },
  };
}

export async function findPictures(
  names: string[],
  kinds: string[],
  signal?: AbortSignal,
) {
  const finder = pictureFinder(kinds, signal);
  await finder.find(names);
  await finder.retry(names);
  return finder.pictures;
}
