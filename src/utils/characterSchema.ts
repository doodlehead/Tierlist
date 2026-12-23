import * as z from "zod/mini";

export const nonBlank = z.string().check(z.regex(/\S/));

export const characterSchema = z.object({
  id: z.int(),
  name: nonBlank,
  // Only items in custom lists can go without. Their tiles show the name.
  imageUrl: z.optional(nonBlank),
  // The Wikipedia article that supplied a custom item's picture.
  article: z.optional(z.string()),
  actor: z.optional(z.string()),
});

export type CharacterDragItem = z.infer<typeof characterSchema>;
