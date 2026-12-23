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
    load: () => import("../rosters/genshin-impact.json"),
    controls: filters.genshinImpact,
  },
  {
    id: 2,
    label: "Honkai: Star Rail",
    imageUrl: igdbImage("cod0ux"),
    detail: "2023 · HoYoverse",
    load: () => import("../rosters/honkai-star-rail.json"),
    controls: filters.honkaiStarRail,
  },
  {
    id: 3,
    label: "Zenless Zone Zero",
    imageUrl: igdbImage("cocnek"),
    detail: "2024 · HoYoverse",
    load: () => import("../rosters/zenless-zone-zero.json"),
    controls: filters.zenlessZoneZero,
  },
  {
    id: 4,
    label: "Wuthering Waves",
    imageUrl: igdbImage("coe0y7"),
    detail: "2024 · Kuro Games",
    load: () => import("../rosters/wuthering-waves.json"),
    controls: filters.wutheringWaves,
  },
  {
    id: 5,
    label: "Fate/Grand Order",
    imageUrl: igdbImage("co1qq4"),
    detail: "2015 · Aniplex",
    load: () => import("../rosters/fate-grand-order.json"),
    controls: filters.fateGrandOrder,
  },
  {
    id: 6,
    label: "Arknights",
    imageUrl: igdbImage("co4uni"),
    detail: "2019 · Hypergryph",
    load: () => import("../rosters/arknights.json"),
    controls: filters.arknights,
  },
  {
    id: 7,
    label: "Blue Archive",
    imageUrl: igdbImage("coaat2"),
    detail: "2021 · Nexon",
    load: () => import("../rosters/blue-archive.json"),
    controls: filters.blueArchive,
  },
  {
    id: 8,
    label: "Goddess of Victory: Nikke",
    imageUrl: igdbImage("co4z90"),
    detail: "2022 · Shift Up",
    load: () => import("../rosters/nikke.json"),
    controls: filters.nikke,
  },
];

export function getGachaGame(id: number) {
  const game = gachaGames.find((option) => option.id === id);
  if (!game) throw new Error("Unknown gacha game");
  return game;
}
