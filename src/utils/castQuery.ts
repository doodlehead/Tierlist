import { queryOptions } from "@tanstack/react-query";
import type { SearchType } from "./common";
import { getCharacters } from "./media";

// The start page and the board share this, so a cast loads once.
export const castQuery = (type: SearchType, id: number) =>
  queryOptions({
    queryKey: ["characters", type, id],
    queryFn: ({ signal }) => getCharacters(type, id, signal),
  });
