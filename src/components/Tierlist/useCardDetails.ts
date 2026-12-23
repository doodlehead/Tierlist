import { useMemo } from "react";
import type { GameStyle } from "../../gameStyles/gameStyle";
import type { CardDetails, GachaRoster } from "./useRoster";

// The rarity and symbols that a game shows on each character's card.
export function useCardDetails(
  { roster, groups }: GachaRoster,
  style?: GameStyle,
) {
  return useMemo(() => {
    if (!style) return undefined;
    const icons = style.badges.map((key) => ({
      key,
      options: new Map(
        groups
          .find((group) => group.key === key)
          ?.options.map((option) => [option.value, option]),
      ),
    }));
    const details = new Map<number, CardDetails>();
    roster.forEach(({ traits }, id) => {
      const rarity = traits?.[style.rarity];
      details.set(id, {
        rarity: rarity === undefined ? undefined : String(rarity),
        badges: icons.flatMap(({ key, options }) => {
          // Someone who counts as several shows the first.
          const name = String([traits?.[key] ?? []].flat()[0] ?? "");
          const { icon, short, ground } = options.get(name) ?? {};
          return icon || short ? [{ name, icon, short, ground }] : [];
        }),
      });
    });
    return (id: number) => details.get(id);
  }, [roster, groups, style]);
}
