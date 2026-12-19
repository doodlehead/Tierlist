import * as z from "zod/mini";

export const nonBlank = z.string().check(z.regex(/\S/));

export const characterSchema = z.object({
  id: z.int(),
  name: nonBlank,
  imageUrl: nonBlank,
  actor: z.optional(z.string()),
});

export type CharacterDragItem = z.infer<typeof characterSchema>;
