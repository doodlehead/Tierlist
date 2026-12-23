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

const api = "https://en.wikipedia.org/w/api.php";
const pictureParams = {
  action: "query",
  format: "json",
  formatversion: 2,
  origin: "*",
  prop: "pageimages|pageprops",
  piprop: "thumbnail",
  pithumbsize: 250,
  pilimit: batchSize,
  // Logos and album covers are rarely under a free licence.
  pilicense: "any",
  ppprop: "disambiguation",
  maxage: day,
  smaxage: day,
};

async function fetchBatch(titles: string[], signal?: AbortSignal) {
  const { data } = await axios.get<unknown>(api, {
    params: { ...pictureParams, redirects: 1, titles: titles.join("|") },
    signal,
    // A list is still useful without pictures, so don't hold it up.
    timeout: 2500,
  });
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

export interface PictureChoice extends Picture {
  // What the article is about, in a few words. Some articles have none.
  about: string;
}

const searchResponse = z.object({
  // Wikipedia can refuse a request without an error status.
  error: z.optional(z.never()),
  // Missing when nothing matches.
  query: z.optional(
    z.object({
      pages: z.array(
        z.object({
          title: z.string(),
          index: z.number(),
          description: z.optional(z.string()),
          thumbnail: z.optional(z.object({ source: z.string() })),
          pageprops: z.optional(z.object({ disambiguation: z.any() })),
        }),
      ),
    }),
  ),
});

// Finds articles with a picture, the best match first.
async function searchArticles(text: string, signal?: AbortSignal) {
  const { data } = await axios.get<unknown>(api, {
    params: {
      ...pictureParams,
      prop: `${pictureParams.prop}|description`,
      generator: "search",
      gsrsearch: text,
      gsrlimit: 20,
    },
    signal,
    timeout: 8000,
  });
  const pages = searchResponse.parse(data).query?.pages ?? [];
  return pages
    .sort((a, b) => a.index - b.index)
    .flatMap(({ title, description, thumbnail, pageprops }): PictureChoice[] =>
      thumbnail && !pageprops
        ? [
            {
              article: title,
              about: description ?? "",
              imageUrl: thumbnail.source.split("?")[0],
            },
          ]
        : [],
    );
}

const maxChoices = 12;

// Offers pictures for someone to choose from. A list's title helps to find what
// an item means there, and the text alone finds its other meanings.
export async function searchPictures(
  text: string,
  listTitle?: string,
  signal?: AbortSignal,
) {
  const [inList, alone] = await Promise.all([
    listTitle ? searchArticles(`${text} ${listTitle}`, signal) : [],
    searchArticles(text, signal),
  ]);
  const choices = new Map<string, PictureChoice>();
  for (const choice of [...inList.slice(0, 8), ...alone, ...inList.slice(8)])
    if (!choices.has(choice.imageUrl)) choices.set(choice.imageUrl, choice);
  return [...choices.values()].slice(0, maxChoices);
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
