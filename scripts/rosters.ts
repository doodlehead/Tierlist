// Refreshes the character lists in src/rosters from community databases. Only
// this script reads those databases, so a list keeps working if one goes away.
// Portraits still load from their sites.
//
//   pnpm rosters                  every game
//   pnpm rosters genshin-impact   some games
//   pnpm rosters --allow-removals accept a list that lost characters
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { z } from "zod";

interface Entry {
  id: number;
  name: string;
  imageUrl: string;
}
interface Candidate extends Entry {
  // Tells characters with the same name apart, such as a class or an element.
  variant?: string;
}

async function getJson<T>(url: string, schema: z.ZodType<T>) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return schema.parse(await response.json());
}

const github = "https://raw.githubusercontent.com";
const now = Date.now() / 1000;

// Yatta also lists characters who are announced but not out yet.
const yatta = <T extends z.ZodRawShape>(shape: T) =>
  z.object({
    data: z.object({
      items: z.record(
        z.string(),
        z.object({
          id: z.union([z.string(), z.number()]),
          name: z.string(),
          icon: z.string(),
          release: z.number(),
          ...shape,
        }),
      ),
    }),
  });
const released = <T extends { id: string | number; release: number }>(
  items: Record<string, T>,
) =>
  Object.values(items)
    .filter(({ release }) => release <= now)
    // The Traveler's IDs end with an element.
    .map((item) => ({ ...item, id: parseInt(String(item.id)) }))
    .sort((a, b) => a.release - b.release || a.id - b.id);

const starRailPaths: Record<string, string> = {
  Knight: "Preservation",
  Rogue: "The Hunt",
  Warrior: "Destruction",
  Mage: "Erudition",
  Shaman: "Harmony",
  Warlock: "Nihility",
  Priest: "Abundance",
  Memory: "Remembrance",
};

const servantClasses: Record<string, string> = {
  moonCancer: "Moon Cancer",
  alterEgo: "Alter Ego",
  beastEresh: "Beast",
};
// These share both their name and class.
const servantVariants: Record<number, string> = {
  220: "Summer",
  424: "Male",
  425: "Female",
};

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

// The file names match the imports in src/utils/gacha.ts.
const sources: Record<string, () => Promise<Candidate[]>> = {
  "genshin-impact": async () => {
    const { data } = await getJson(
      "https://gi.yatta.moe/api/v2/en/avatar",
      yatta({}),
    );
    return (
      released(data.items)
        // Dress-up dolls for player-made stages, not characters.
        .filter(({ name }) => !/^Manekina?$/.test(name))
        .map(({ id, name, icon }) => ({
          id,
          name,
          imageUrl: `https://gi.yatta.moe/assets/UI/${icon}.png`,
        }))
    );
  },
  "honkai-star-rail": async () => {
    const { data } = await getJson(
      "https://sr.yatta.moe/api/v2/en/avatar",
      yatta({ types: z.object({ pathType: z.string() }) }),
    );
    return released(data.items).map(({ id, name, icon, types }) => ({
      id,
      name,
      variant: starRailPaths[types.pathType] ?? types.pathType,
      imageUrl: `https://sr.yatta.moe/hsr/assets/UI/avatar/medium/${icon}.png`,
    }));
  },
  "zenless-zone-zero": async () => {
    const store = `${github}/EnkaNetwork/API-docs/master/store/zzz`;
    const [agents, { en }] = await Promise.all([
      getJson(
        `${store}/avatars.json`,
        z.record(
          z.string(),
          z.object({ Name: z.string(), CircleIcon: z.string() }),
        ),
      ),
      getJson(
        `${store}/locs.json`,
        z.object({ en: z.record(z.string(), z.string()) }),
      ),
    ]);
    return Object.entries(agents).flatMap(([id, { Name, CircleIcon }]) => {
      const name = en[Name];
      return name
        ? {
            id: Number(id),
            name,
            imageUrl: `https://enka.network${CircleIcon}`,
          }
        : [];
    });
  },
  "wuthering-waves": async () => {
    const { roleList } = await getJson(
      "https://api.encore.moe/en/character",
      z.object({
        roleList: z.array(
          z.object({ Id: z.int(), Name: z.string(), RoleHeadIcon: z.url() }),
        ),
      }),
    );
    return roleList.map(({ Id, Name, RoleHeadIcon }) => ({
      id: Id,
      name: Name,
      imageUrl: RoleHeadIcon,
    }));
  },
  "fate-grand-order": async () => {
    const servants = await getJson(
      "https://api.atlasacademy.io/export/NA/basic_servant.json",
      z.array(
        z.object({
          collectionNo: z.int(),
          name: z.string(),
          type: z.string(),
          className: z.string(),
          face: z.url(),
        }),
      ),
    );
    return servants
      .filter(
        ({ collectionNo, type }) =>
          collectionNo > 0 && type !== "enemyCollectionDetail",
      )
      .sort((a, b) => a.collectionNo - b.collectionNo)
      .map(({ collectionNo, name, className, face }) => ({
        id: collectionNo,
        name,
        variant:
          servantVariants[collectionNo] ??
          servantClasses[className] ??
          capitalize(className),
        imageUrl: face,
      }));
  },
  arknights: async () => {
    const operators = await getJson(
      `${github}/ArknightsAssets/ArknightsGamedata/master/en/gamedata/excel/character_table.json`,
      z.record(
        z.string(),
        z.object({
          name: z.string(),
          rarity: z.string(),
          isNotObtainable: z.boolean(),
        }),
      ),
    );
    return (
      Object.entries(operators)
        // The table also holds summons and devices.
        .filter(
          ([key, item]) => /^char_\d+_/.test(key) && !item.isNotObtainable,
        )
        .map(([key, { name, rarity }]) => ({
          id: parseInt(key.slice("char_".length)),
          name,
          rarity,
          // jsDelivr sometimes refuses files from a repository this large.
          imageUrl: `${github}/yuanyan3060/ArknightsGameResource/main/avatar/${key}.png`,
        }))
        // The rarest first, since the game gives no order.
        .sort((a, b) => b.rarity.localeCompare(a.rarity) || a.id - b.id)
    );
  },
  "blue-archive": async () => {
    const students = await getJson(
      "https://schaledb.com/data/en/students.min.json",
      z.record(
        z.string(),
        z.object({
          Id: z.int(),
          Name: z.string(),
          DefaultOrder: z.number(),
          // Japan, global, then China.
          IsReleased: z.tuple([z.boolean(), z.boolean(), z.boolean()]),
        }),
      ),
    );
    return Object.values(students)
      .filter(({ IsReleased }) => IsReleased[1])
      .sort((a, b) => a.DefaultOrder - b.DefaultOrder || a.Id - b.Id)
      .map(({ Id, Name }) => ({
        id: Id,
        name: Name,
        imageUrl: `https://schaledb.com/images/student/collection/${Id}.webp`,
      }));
  },
  nikke: async () => {
    const { characters } = await getJson(
      "https://nikke-api.pages.dev/api/nikkes?lang=en",
      z.object({
        characters: z.array(
          z.object({
            resourceId: z.int(),
            name: z.string(),
            corporation: z.string(),
            images: z.object({ medium: z.url() }),
          }),
        ),
      }),
    );
    return characters
      .map(({ resourceId, name, corporation, images }) => ({
        id: resourceId,
        name,
        variant: capitalize(corporation),
        imageUrl: images.medium,
      }))
      .sort((a, b) => a.id - b.id);
  },
};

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
  return named.flatMap(({ id, name, variant, imageUrl }) => {
    let label = name;
    if (variant && (ids.get(name)?.size ?? 0) > 1)
      label = name.endsWith(")")
        ? `${name.slice(0, -1)}, ${variant})`
        : `${name} (${variant})`;
    if (!label || seen.has(label)) return [];
    seen.add(label);
    return { id, name: label, imageUrl };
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

async function refresh(game: string, allowRemovals: boolean) {
  const file = new URL(`../src/rosters/${game}.json`, import.meta.url);
  const old: Entry[] = existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as Entry[])
    : [];
  const { kept, missing } = await withPortraits(
    tidy(await sources[game]()),
    new Set(old.map(({ imageUrl }) => imageUrl)),
  );
  const ids = new Set(kept.map(({ id }) => id));
  if (!kept.length) throw new Error("The list is empty");
  if (ids.size !== kept.length) throw new Error("Two characters share an ID");
  // Saves and shared links hold these IDs, so a character should never go.
  const removed = old.filter(({ id }) => !ids.has(id));
  if (removed.length && !allowRemovals)
    throw new Error(
      `Lost ${removed.map(({ name }) => name).join(", ")}. Check the source, then use --allow-removals`,
    );
  writeFileSync(file, JSON.stringify(kept, null, 2) + "\n");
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
