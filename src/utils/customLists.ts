import axios from "axios";
import { queryOptions } from "@tanstack/react-query";
import * as z from "zod/mini";
import { nonBlank, type CharacterDragItem } from "./characterSchema";
import { capitalize } from "./common";
import { findPictures } from "./wikipedia";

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

const listSchema = z.object({
  items: z.array(nonBlank),
  // Usually empty for ideas and opinions. Missing when the server couldn't tell.
  kinds: z.optional(z.array(z.string())),
});

export const customListQuery = (category: string) => {
  // One spelling per category, so repeats come from the cache.
  const q = tidy(category).toLowerCase();
  return queryOptions({
    queryKey: ["custom-list", q],
    queryFn: async ({ signal }) => {
      const { data } = await axios.get<unknown>("/api/items", {
        params: { q },
        signal,
      });
      const { items, kinds } = listSchema.parse(data);
      // Without pictures, tiles show their names.
      const found = await findPictures(items, kinds ?? [], signal).catch(
        () => undefined,
      );
      // Looking up an idea such as "Fees" finds a picture that doesn't fit. Few
      // ideas have one at all, so a list that is mostly names stays as text.
      const ideas =
        kinds?.length === 0 && !!found && found.size < items.length / 2;
      const pictures = ideas ? undefined : found;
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
