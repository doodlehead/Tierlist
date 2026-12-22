import { queryOptions, skipToken } from "@tanstack/react-query";
import type { SearchType } from "./common";
import { getCharacters, getTitleInfo } from "./media";
import { titleMediaId } from "./mediaIds";

// The start page and the board share this, so a cast loads once.
export const castQuery = (type: SearchType, id: number) =>
  queryOptions({
    queryKey: ["characters", type, id],
    queryFn: ({ signal }) => getCharacters(type, id, signal),
  });

// Names a title that is only known by its ID.
export const titleInfoQuery = (title?: { type: SearchType; id: number }) =>
  queryOptions({
    queryKey: ["title-info", title && titleMediaId(title.type, title.id)],
    queryFn: title
      ? ({ signal }) => getTitleInfo(title.type, title.id, signal)
      : skipToken,
    staleTime: Infinity,
  });
