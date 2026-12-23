import type { CharacterDragItem } from "./characterSchema";
import * as filters from "./gachaFilters";
import { igdbImage } from "./igdb";
import type { RosterControls, Traits } from "./rosterFilters";

export interface RosterCharacter extends CharacterDragItem {
  traits?: Traits;
}

interface GachaGame {
  // Saves and shared links use these IDs, so never change or reuse one.
  id: number;
  label: string;
  imageUrl: string;
  detail: string;
  // Other names people search for.
  aliases: string[];
  // Each roster is its own download. `pnpm rosters` writes them.
  load: () => Promise<{ default: RosterCharacter[] }>;
  // How its players sort and filter.
  controls: RosterControls;
}

export const gachaGames: GachaGame[] = [
  {
    id: 1,
    label: "Genshin Impact",
    imageUrl: igdbImage("coa9dy"),
    detail: "2020 · HoYoverse",
    aliases: ["gi", "yuanshen"],
    load: () => import("../rosters/genshin-impact.json"),
    controls: filters.genshinImpact,
  },
  {
    id: 2,
    label: "Honkai: Star Rail",
    imageUrl: igdbImage("cod0ux"),
    detail: "2023 · HoYoverse",
    aliases: ["hsr"],
    load: () => import("../rosters/honkai-star-rail.json"),
    controls: filters.honkaiStarRail,
  },
  {
    id: 3,
    label: "Zenless Zone Zero",
    imageUrl: igdbImage("cocnek"),
    detail: "2024 · HoYoverse",
    aliases: ["zzz"],
    load: () => import("../rosters/zenless-zone-zero.json"),
    controls: filters.zenlessZoneZero,
  },
  {
    id: 4,
    label: "Wuthering Waves",
    imageUrl: igdbImage("coe0y7"),
    detail: "2024 · Kuro Games",
    aliases: ["wuwa", "ww"],
    load: () => import("../rosters/wuthering-waves.json"),
    controls: filters.wutheringWaves,
  },
  {
    id: 5,
    label: "Fate/Grand Order",
    imageUrl: igdbImage("co1qq4"),
    detail: "2015 · Aniplex",
    aliases: ["fgo"],
    load: () => import("../rosters/fate-grand-order.json"),
    controls: filters.fateGrandOrder,
  },
  {
    id: 6,
    label: "Arknights",
    imageUrl: igdbImage("co4uni"),
    detail: "2019 · Hypergryph",
    aliases: ["ak"],
    load: () => import("../rosters/arknights.json"),
    controls: filters.arknights,
  },
  {
    id: 7,
    label: "Blue Archive",
    imageUrl: igdbImage("coaat2"),
    detail: "2021 · Nexon",
    aliases: ["ba"],
    load: () => import("../rosters/blue-archive.json"),
    controls: filters.blueArchive,
  },
  {
    id: 8,
    label: "Goddess of Victory: Nikke",
    imageUrl: igdbImage("co4z90"),
    detail: "2022 · Shift Up",
    aliases: [],
    load: () => import("../rosters/nikke.json"),
    controls: filters.nikke,
  },
];

// Ignores punctuation, so "fate grand order" finds Fate/Grand Order.
const plain = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export function searchGachaGames(term: string) {
  const wanted = plain(term);
  if (!wanted) return [];
  return gachaGames.filter(
    ({ label, aliases }) =>
      plain(label).includes(wanted) || aliases.includes(wanted),
  );
}

export function getGachaGame(id: number) {
  const game = gachaGames.find((option) => option.id === id);
  if (!game) throw new Error("Unknown gacha game");
  return game;
}
