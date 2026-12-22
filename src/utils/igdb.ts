import axios from "axios";
import * as z from "zod/mini";
import { nonBlank } from "./characterSchema";

const image = z.nullish(
  z.object({
    image_id: z.string().check(z.regex(/^[a-zA-Z0-9_-]+$/)),
  }),
);
const item = { id: z.int(), name: nonBlank };
const games = z.array(
  z.object({
    ...item,
    cover: image,
    // Unix seconds.
    first_release_date: z.nullish(z.number()),
  }),
);
const characters = z.array(z.object({ ...item, mug_shot: image }));

export function igdbImage(id: string) {
  return `https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg`;
}

// Many IGDB characters lack portraits. Keep their tiles distinct in saved PNGs too.
export function gameInitials(name: string) {
  const initials =
    name
      .match(/[\p{L}\p{N}]+/gu)
      ?.slice(0, 2)
      .map((word) => [...word][0])
      .join("")
      .toUpperCase() || "?";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#194f50"/><text x="50" y="64" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="39" fill="#b4f4e7">${initials}</text></svg>`;
  // The export library nests this URL inside another SVG data URL.
  return (
    "data:image/svg+xml;base64," +
    btoa(String.fromCharCode(...new TextEncoder().encode(svg)))
  );
}

export async function searchGames(term: string, signal: AbortSignal) {
  const { data } = await axios.get<unknown>("/api/igdb", {
    params: { q: term },
    signal,
  });
  return games.parse(data);
}

export async function getGame(id: number, signal: AbortSignal) {
  const { data } = await axios.get<unknown>("/api/igdb", {
    params: { title: id },
    signal,
  });
  return games.parse(data)[0];
}

export async function getGameCharacters(id: number, signal: AbortSignal) {
  const { data } = await axios.get<unknown>("/api/igdb", {
    params: { game: id },
    signal,
  });
  return characters.parse(data);
}
