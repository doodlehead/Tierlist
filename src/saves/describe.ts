import type { Board } from "../components/Tierlist/boardReducer";

export function timeAgo(savedAt: string) {
  const date = new Date(savedAt);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 60) return relative.format(-minutes, "minute");
  if (minutes < 60 * 24)
    return relative.format(-Math.floor(minutes / 60), "hour");
  const days = Math.floor(minutes / (60 * 24));
  if (days < 7) return relative.format(-days, "day");
  return date.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

export function progress({ tiers, unranked }: Board) {
  const ranked = tiers.reduce((sum, tier) => sum + tier.items.length, 0);
  const total = ranked + unranked.length;
  if (!ranked) return `None of ${total} ranked`;
  return unranked.length
    ? `${ranked} of ${total} ranked`
    : `All ${total} ranked`;
}
