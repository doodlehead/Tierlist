import { createContext, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { castQuery } from "../../utils/castQuery";
import { SearchType } from "../../utils/common";
import { gachaGames } from "../../utils/gacha";
import type { CastMember } from "../../utils/media";
import { parseTitleMediaId } from "../../utils/mediaIds";
import { availableGroups } from "../../utils/rosterFilters";

const indexRoster = (cast: CastMember[]) =>
  new Map(cast.map(({ id, traits }, index) => [id, { index, traits }]));

const noRoster: ReturnType<typeof indexRoster> = new Map();

// Like favorites, traits stay out of saves, so they come from the cast.
export function useRoster(mediaId: string) {
  const { type, id } = parseTitleMediaId(mediaId) ?? {};
  const controls =
    type === SearchType.Gacha
      ? gachaGames.find((game) => game.id === id)?.controls
      : undefined;
  const { data: roster = noRoster } = useQuery({
    ...castQuery(SearchType.Gacha, id ?? 0),
    enabled: !!controls,
    select: indexRoster,
  });
  const groups = useMemo(
    () =>
      availableGroups(
        controls?.groups ?? [],
        [...roster.values()].map(({ traits }) => traits ?? {}),
      ),
    [controls, roster],
  );
  return { roster, groups, sorts: controls?.sorts ?? [] };
}

export type GachaRoster = ReturnType<typeof useRoster>;

// What a game prints on a character's card, for boards in that game's style.
export interface CardDetails {
  rarity?: string;
  badges: { name: string; icon?: string; short?: string; ground?: string }[];
}

export const CardContext = createContext<
  ((id: number) => CardDetails | undefined) | undefined
>(undefined);
