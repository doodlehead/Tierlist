// Refreshes the character lists in src/rosters from community databases. Only
// this script reads those databases, so a list keeps working if one goes away.
// Portraits still load from their sites.
//
//   pnpm rosters                  every game
//   pnpm rosters genshin-impact   some games
//   pnpm rosters --allow-removals accept a list that lost characters
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  orders,
  sources,
  type Candidate,
  type Entry,
} from "./rosterSources.ts";

// Adds the variant to names that several characters share. Any still alike are
// one character with two bodies or roles, so only the first stays.
function tidy(candidates: Candidate[]): Entry[] {
  const named = candidates.map((item) => ({
    ...item,
    name: item.name
      .replace(/<[^>]*>/g, "")
      .normalize("NFC")
      .trim(),
  }));
  const ids = new Map<string, Set<number>>();
  for (const { id, name } of named)
    ids.set(name, (ids.get(name) ?? new Set()).add(id));
  const seen = new Set<string>();
  return named.flatMap(({ id, name, variant, imageUrl, traits }) => {
    let label = name;
    if (variant && (ids.get(name)?.size ?? 0) > 1)
      label = name.endsWith(")")
        ? `${name.slice(0, -1)}, ${variant})`
        : `${name} (${variant})`;
    if (!label || seen.has(label)) return [];
    seen.add(label);
    return { id, name: label, imageUrl, traits };
  });
}

async function hasPortrait({ imageUrl }: Entry) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(imageUrl, {
      method: "HEAD",
      signal: AbortSignal.timeout(20_000),
    }).catch(() => undefined);
    if (response?.ok)
      return !!response.headers.get("content-type")?.startsWith("image/");
    if (response?.status === 404) return false;
    await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
  }
  // Leaving characters out because a site is down would lose real ones.
  throw new Error(`Could not check ${imageUrl}`);
}

async function withPortraits(entries: Entry[], known: Set<string>) {
  const missing = new Set<Entry>();
  const queue = entries.filter(({ imageUrl }) => !known.has(imageUrl));
  const check = async () => {
    for (let entry = queue.pop(); entry; entry = queue.pop())
      if (!(await hasPortrait(entry))) missing.add(entry);
  };
  await Promise.all(Array.from({ length: 6 }, check));
  return {
    kept: entries.filter((entry) => !missing.has(entry)),
    missing: [...missing],
  };
}

// A source that is down leaves its traits undefined. What it said last time is
// better than nothing.
function withOldTraits(entries: Entry[], old: Entry[]) {
  const before = new Map(old.map(({ id, traits }) => [id, traits]));
  return entries.map((entry) => ({
    ...entry,
    traits: Object.fromEntries(
      Object.entries(entry.traits).map(([key, value]) => [
        key,
        value ?? before.get(entry.id)?.[key],
      ]),
    ),
  }));
}

const withoutEmpty = (_: string, value: unknown) =>
  Array.isArray(value) && !value.length ? undefined : value;

async function refresh(game: string, allowRemovals: boolean) {
  const file = new URL(`../src/rosters/${game}.json`, import.meta.url);
  const old: Entry[] = existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as Entry[])
    : [];
  const { kept, missing } = await withPortraits(
    withOldTraits(tidy(await sources[game]()), old),
    new Set(old.map(({ imageUrl }) => imageUrl)),
  );
  const order = orders[game];
  if (order) kept.sort(order);
  const ids = new Set(kept.map(({ id }) => id));
  if (!kept.length) throw new Error("The list is empty");
  if (ids.size !== kept.length) throw new Error("Two characters share an ID");
  // Saves and shared links hold these IDs, so a character should never go.
  const removed = old.filter(({ id }) => !ids.has(id));
  if (removed.length && !allowRemovals)
    throw new Error(
      `Lost ${removed.map(({ name }) => name).join(", ")}. Check the source, then use --allow-removals`,
    );
  // A line each, so a pull request shows who changed.
  const lines = kept.map((entry) => JSON.stringify(entry, withoutEmpty));
  writeFileSync(file, `[\n${lines.join(",\n")}\n]\n`);
  const before = new Set(old.map(({ id }) => id));
  const added = kept.filter(({ id }) => !before.has(id));
  console.log(
    `${game}: ${kept.length} characters`,
    old.length && added.length
      ? `, new: ${added.map(({ name }) => name).join(", ")}`
      : "",
    missing.length
      ? `, no portrait: ${missing.map(({ name }) => name).join(", ")}`
      : "",
  );
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { "allow-removals": { type: "boolean", default: false } },
});
const unknown = positionals.filter((game) => !(game in sources));
if (unknown.length) throw new Error(`Unknown game: ${unknown.join(", ")}`);

const games = positionals.length ? positionals : Object.keys(sources);
// One game's failure leaves its old list alone and doesn't stop the others.
await Promise.all(
  games.map((game) =>
    refresh(game, values["allow-removals"]).catch((error: unknown) => {
      console.error(
        `${game}: ${error instanceof Error ? error.message : String(error)}`,
      );
      process.exitCode = 1;
    }),
  ),
);
