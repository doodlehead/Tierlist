import type { Board } from "./boardReducer";
import { DefaultTiers } from "./constants";
import { legacySaveSchema, saveSchema, saveVersion } from "./saveSchemas";

export class SaveFormatError extends Error {}

const invalidSave = "This saved tierlist contains invalid data.";

export function getSaveVersion(data: unknown) {
  if (data && typeof data === "object" && "version" in data) {
    if (typeof data.version === "number" && data.version > saveVersion) {
      throw new SaveFormatError(
        "This tierlist was saved with a newer version of the app."
      );
    }
    if (data.version !== saveVersion) throw new SaveFormatError(invalidSave);
    return saveVersion;
  }
  return "legacy";
}

function readLegacySave(data: unknown) {
  const result = legacySaveSchema.safeParse(data);
  if (!result.success) throw new SaveFormatError(invalidSave);
  const { tierNames, sorted, unsorted } = result.data;
  const names = tierNames ?? DefaultTiers;
  // Early saves could omit trailing empty rows. Never drop a row of characters.
  if (
    sorted.length > names.length ||
    (tierNames && sorted.length !== names.length)
  ) {
    throw new SaveFormatError(invalidSave);
  }
  return {
    tiers: names.map((name, i) => ({ name, items: sorted[i] ?? [] })),
    unranked: unsorted,
  };
}

function readSave(data: unknown) {
  if (getSaveVersion(data) === "legacy") return readLegacySave(data);
  const result = saveSchema.safeParse(data);
  if (!result.success) throw new SaveFormatError(invalidSave);
  return result.data;
}

export function restoreBoard(data: unknown): Board {
  const saved = readSave(data);
  return {
    tiers: saved.tiers.map((tier, id) => ({ ...tier, id })),
    unranked: saved.unranked,
  };
}
