import * as z from "zod/mini";
import {
  characterSchema,
  nonBlank,
  type CharacterDragItem,
} from "../../utils/characterSchema";

const characters = z.array(characterSchema);
export const saveVersion = 2;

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
    z.refine(({ sorted, unsorted }) => uniqueCharacters([...sorted, unsorted]))
  );

export const saveSchema = z
  .object({
    version: z.literal(saveVersion),
    savedAt: z.iso.datetime(),
    tiers: z.array(z.object({ name: nonBlank, items: characters })),
    unranked: characters,
  })
  .check(
    z.refine(({ tiers, unranked }) =>
      uniqueCharacters([...tiers.map((tier) => tier.items), unranked])
    )
  );
