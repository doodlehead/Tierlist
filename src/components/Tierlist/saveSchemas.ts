import * as z from "zod/mini";
import {
  characterSchema,
  nonBlank,
  type CharacterDragItem,
} from "../../utils/characterSchema";

const characters = z.array(characterSchema);
export const saveVersion = 3;

function uniqueCharacters(lists: CharacterDragItem[][]) {
  const ids = new Set<number>();
  for (const list of lists) {
    for (const { id } of list) {
      if (ids.has(id)) return false;
      ids.add(id);
    }
  }
  return true;
}

export const legacySaveSchema = z
  .object({
    tierNames: z.optional(z.array(nonBlank)),
    sorted: z.array(characters),
    unsorted: characters,
  })
  .check(
    z.refine(({ sorted, unsorted }) => uniqueCharacters([...sorted, unsorted])),
  );

const savedTier = z.object({ name: nonBlank, items: characters });

const saveFields = {
  savedAt: z.iso.datetime(),
  // Optional because saves made before the Saved panel only had a media ID.
  title: z.optional(nonBlank),
  imageUrl: z.optional(nonBlank),
  unranked: characters,
};

function hasUniqueCharacters({
  tiers,
  unranked,
}: {
  tiers: z.infer<typeof savedTier>[];
  unranked: CharacterDragItem[];
}) {
  return uniqueCharacters([...tiers.map((tier) => tier.items), unranked]);
}

export const saveSchemaV2 = z
  .object({
    ...saveFields,
    version: z.literal(2),
    tiers: z.array(savedTier),
  })
  .check(z.refine(hasUniqueCharacters));

export const saveSchema = z
  .object({
    ...saveFields,
    version: z.literal(saveVersion),
    tiers: z.array(
      z.extend(savedTier, {
        color: z.string().check(z.regex(/^#[0-9a-f]{6}$/i)),
      }),
    ),
  })
  .check(z.refine(hasUniqueCharacters));
