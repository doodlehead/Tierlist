import { useEffect, useState, useSyncExternalStore } from "react";
import { SearchType } from "../utils/common";
import { parseTitleMediaId } from "../utils/mediaIds";
import {
  customStyleEnabled,
  hasGameStyle,
  loadedGameStyle,
  loadGameStyle,
  onCustomStyleChange,
} from "./gameStyle";

export function gachaGameId(mediaId?: string) {
  const { type, id } = (mediaId && parseTitleMediaId(mediaId)) || {};
  return type === SearchType.Gacha ? id : undefined;
}

// The look that a board has right now, if game themes are on and it has loaded.
export function useGameStyle(mediaId?: string) {
  const gameId = gachaGameId(mediaId);
  const enabled = useSyncExternalStore(onCustomStyleChange, customStyleEnabled);
  const wanted = enabled && hasGameStyle(gameId) ? gameId : undefined;
  const [, setLoads] = useState(0);
  const style = loadedGameStyle(wanted);

  useEffect(() => {
    if (wanted === undefined || style) return;
    let stale = false;
    loadGameStyle(wanted).then(
      () => !stale && setLoads((count) => count + 1),
      // The board works without it.
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [wanted, style]);

  return style;
}
