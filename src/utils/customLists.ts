import { queryOptions } from "@tanstack/react-query";
import type { CharacterDragItem } from "./characterSchema";
import { capitalize } from "./common";
import { fetchItems } from "./itemStream";
import { findPictures, pictureFinder, type Picture } from "./wikipedia";

// The server refuses longer categories.
export const maxCategoryLength = 60;
export const maxItemNameLength = 80;
export const maxItems = 200;

const prefix = "custom-";

const tidy = (category: string) =>
  category.normalize("NFC").trim().replace(/\s+/g, " ");

// Saves use this as a storage key, so keep it stable. It holds the whole
// category, since shortening it could mix up names such as C and C++.
export const customMediaId = (category: string) =>
  prefix + tidy(category).toLowerCase();

export const parseCustomId = (mediaId: string) =>
  mediaId.startsWith(prefix) && mediaId.length > prefix.length
    ? { title: capitalize(mediaId.slice(prefix.length)) }
    : undefined;

export function customBoard(category: string, initial: CharacterDragItem[]) {
  const title = capitalize(tidy(category));
  return {
    mediaId: customMediaId(category),
    title,
    info: { title },
    anime: false,
    initial,
  };
}

// Says why a category can't be used, or returns nothing when it can.
export function categoryProblem(category: string) {
  const text = tidy(category);
  if (text.length < 2 || !/[\p{L}\p{N}]/u.test(text))
    return "Enter a category with at least two characters.";
}

export interface ListProgress {
  names: string[];
  pictures: ReadonlyMap<string, Picture>;
  // Every name is in, and their pictures are next.
  finished?: boolean;
}

// Pictures are looked up in groups while the rest is still being written. The
// titles for 16 names fill one request. A small first group shows some sooner.
const firstGroup = 8;
const groupSize = 16;

function findWhileWriting(signal: AbortSignal, onFound: () => void) {
  let finder: ReturnType<typeof pictureFinder> | undefined;
  const asked = new Set<string>();
  let complete = true;
  const searches: Promise<void>[] = [];
  const find = (names: string[]) => {
    names.forEach((name) => asked.add(name));
    const search = finder?.find(names).then(onFound, () => {
      complete = false;
    });
    if (search) searches.push(search);
  };
  return {
    pictures: () => finder?.pictures ?? new Map<string, Picture>(),
    add(names: string[], kinds?: string[]) {
      // Ideas have to wait, since most of their pictures won't fit.
      if (!kinds?.length) return;
      finder ??= pictureFinder(kinds, signal);
      for (;;) {
        const size = asked.size ? groupSize : firstGroup;
        if (names.length < asked.size + size) return;
        find(names.slice(asked.size, asked.size + size));
      }
    },
    // Returns nothing when some couldn't be looked up.
    async finish(names: string[], kinds: string[]) {
      if (!finder) return findPictures(names, kinds, signal);
      const known = finder;
      // A backup can finish with a different list than the one that was started.
      const rest = names.filter((name) => !asked.has(name));
      if (rest.length) find(rest);
      await Promise.all(searches);
      await known.retry(names);
      return complete ? known.pictures : undefined;
    },
  };
}

export const customListQuery = (
  category: string,
  onProgress?: (progress: ListProgress) => void,
) => {
  // One spelling per category, so repeats come from the cache.
  const q = tidy(category).toLowerCase();
  return queryOptions({
    queryKey: ["custom-list", q],
    queryFn: async ({ signal }) => {
      let progress: Omit<ListProgress, "pictures"> = { names: [] };
      const report = () =>
        onProgress?.({ ...progress, pictures: new Map(search.pictures()) });
      const search = findWhileWriting(signal, report);
      const { items, kinds } = await fetchItems(q, signal, (names, kinds) => {
        progress = { names };
        search.add(names, kinds);
        report();
      });
      progress = { names: items, finished: true };
      report();
      // Without pictures, tiles show their names.
      const found = await search
        .finish(items, kinds ?? [])
        .catch(() => undefined);
      const all = found ?? search.pictures();
      // Looking up an idea such as "Fees" finds a picture that doesn't fit. Few
      // ideas have one at all, so a list that is mostly names stays as text.
      const ideas = kinds?.length === 0 && all.size < items.length / 2;
      const pictures = ideas ? undefined : all;
      return {
        complete: !!found,
        items: items.map((name, index): CharacterDragItem => ({
          id: index + 1,
          name,
          ...pictures?.get(name),
        })),
      };
    },
    // Asking again gives missing pictures another chance.
    staleTime: ({ state }) => (state.data?.complete ? 10 * 60 * 1000 : 0),
    // The server already tries two providers.
    retry: false,
  });
};

// Waits for pictures to load, so the board doesn't open with blank tiles. Slow
// ones can finish there.
export function preload(items: CharacterDragItem[], limit = 1000) {
  const loads = items.flatMap(({ imageUrl }) =>
    imageUrl
      ? new Promise<void>((resolve) => {
          const image = new Image();
          image.onload = image.onerror = () => resolve();
          image.src = imageUrl;
        })
      : [],
  );
  const timeout = new Promise((resolve) => setTimeout(resolve, limit));
  return Promise.race([Promise.all(loads), timeout]);
}

const nameKey = (name: string) => tidy(name).toLowerCase();
export const sameName = (a: string, b: string) => nameKey(a) === nameKey(b);

// Works out what a list holds from the articles it uses, such as "dog breed"
// from "Boxer (dog breed)". This also works for saved and shared lists.
export function listKinds(items: CharacterDragItem[]) {
  const counts = new Map<string, number>();
  for (const { article } of items) {
    const kind = / \(([^()]+)\)$/.exec(article ?? "")?.[1];
    if (kind) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return [...counts]
    .sort(([, a], [, b]) => b - a)
    .slice(0, 2)
    .map(([kind]) => kind);
}
