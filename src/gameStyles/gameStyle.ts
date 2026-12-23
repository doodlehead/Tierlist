import type { ComponentType } from "react";

// A gacha game's own look for the board. Each one is its own download, and its
// stylesheet only applies while <html> carries its key.
export interface GameStyle {
  key: string;
  // Behind the whole page.
  Backdrop: ComponentType;
  // Covers the page while the look changes underneath. The first time is how
  // long it takes to close, and the second how long it takes to open.
  Cover: ComponentType;
  coverTimes: [number, number];
  // Plays around a character who lands in the top tier.
  Flourish: ComponentType<{ rarity?: string }>;
  flourishTime: number;
  // Traits whose symbols the game puts on its character cards.
  badges: string[];
  // The trait that sets a card's color.
  rarity: string;
}

type Loader = () => Promise<{ default: GameStyle }>;

// By the IDs in utils/gacha.ts.
const loaders: Partial<Record<number, Loader>> = {
  1: () => import("./genshin/index"),
  2: () => import("./starRail/index"),
  3: () => import("./zenlessZoneZero/index"),
  4: () => import("./wutheringWaves/index"),
  5: () => import("./fateGrandOrder/index"),
  6: () => import("./arknights/index"),
  7: () => import("./blueArchive/index"),
  8: () => import("./nikke/index"),
};

const loaded = new Map<number, GameStyle>();

export const hasGameStyle = (gameId?: number) =>
  gameId !== undefined && gameId in loaders;

export const loadedGameStyle = (gameId?: number) =>
  gameId === undefined ? undefined : loaded.get(gameId);

export async function loadGameStyle(gameId: number) {
  const load = loaders[gameId];
  if (!load) throw new Error("This game has no style");
  const style = (await load()).default;
  loaded.set(gameId, style);
  return style;
}

const storageKey = "tierlist-custom-style";
const listeners = new Set<() => void>();
let enabled: boolean | undefined;

// One choice for every gacha game, like dark mode.
export function customStyleEnabled() {
  if (enabled === undefined) {
    try {
      enabled = localStorage.getItem(storageKey) === "on";
    } catch {
      enabled = false;
    }
  }
  return enabled;
}

export function setCustomStyle(on: boolean) {
  enabled = on;
  try {
    if (on) localStorage.setItem(storageKey, "on");
    else localStorage.removeItem(storageKey);
  } catch {
    // It still applies until the page reloads.
  }
  listeners.forEach((notify) => notify());
}

export function onCustomStyleChange(notify: () => void) {
  listeners.add(notify);
  return () => void listeners.delete(notify);
}
