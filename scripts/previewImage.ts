// Draws the picture that links to the first screen show when shared:
//   pnpm preview:image
// Run it after changing the card in server/preview/cards.tsx.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "vite";

const root = join(import.meta.dirname, "..");

// A mix of everything the app can rank. Names are as each provider spells them.
const sample = [
  {
    name: "S",
    cast: [
      ["Anime", 52991, "Frieren"],
      ["TVshow", 169, "Walter White"],
      ["Gacha", 1, "Venti"],
      ["Anime", 21, "Luffy"],
    ],
  },
  {
    name: "A",
    cast: [
      ["TVshow", 82, "Tyrion"],
      ["Anime", 40748, "Gojou"],
      ["Game", 1942, "Geralt"],
      ["TVshow", 2993, "Eleven"],
      ["Gacha", 2, "Kafka"],
    ],
  },
  {
    name: "B",
    cast: [
      ["Anime", 5114, "Elric, Edward"],
      ["TVshow", 169, "Jesse"],
      ["Gacha", 1, "Diluc"],
    ],
  },
  {
    name: "C",
    cast: [
      ["TVshow", 82, "Jon Snow"],
      ["Anime", 21, "Zoro"],
      ["Gacha", 3, "Anby"],
      ["TVshow", 2993, "Dustin"],
    ],
  },
  {
    name: "D",
    cast: [
      ["TVshow", 82, "Cersei"],
      ["Gacha", 1, "Lisa"],
    ],
  },
] as const;

const server = await createServer({
  root,
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const { getCharacters } = (await server.ssrLoadModule(
    "/src/utils/media.ts",
  )) as typeof import("../src/utils/media.ts");
  const { SearchType } = (await server.ssrLoadModule(
    "/src/utils/common.ts",
  )) as typeof import("../src/utils/common.ts");
  const { defaultTierColor } = (await server.ssrLoadModule(
    "/src/components/Tierlist/constants.ts",
  )) as typeof import("../src/components/Tierlist/constants.ts");
  const { homeCard } = (await server.ssrLoadModule(
    "/server/preview/cards.tsx",
  )) as typeof import("../server/preview/cards.tsx");
  const { default: axios } = await import("axios");
  // Games come from the site's own API, which holds the key.
  axios.defaults.baseURL = "https://tierlist-fawn.vercel.app";

  const casts = new Map<string, ReturnType<typeof getCharacters>>();
  const find = async (
    type: keyof typeof SearchType,
    id: number,
    name: string,
  ) => {
    const key = `${type} ${id}`;
    const cast =
      casts.get(key) ??
      getCharacters(SearchType[type], id, AbortSignal.timeout(15_000));
    casts.set(key, cast);
    const character = (await cast).find((item) => item.name.includes(name));
    if (!character) throw new Error(`No ${name} in ${key}`);
    return character;
  };
  const tiers = await Promise.all(
    sample.map(async ({ name, cast }, index) => ({
      name,
      color: defaultTierColor(index),
      items: await Promise.all(
        cast.map(([type, id, name]) => find(type, id, name)),
      ),
    })),
  );
  const card = await homeCard(tiers);
  writeFileSync(join(root, "public/preview.jpg"), card);
  console.log(`Saved public/preview.jpg, ${Math.round(card.length / 1024)} KB`);
} finally {
  await server.close();
}
