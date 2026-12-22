import { useCallback, useEffect, useState } from "react";
import { readSavedLists } from "../../saves/savedLists";

export function useSavedLists() {
  const [saves, setSaves] = useState(readSavedLists);
  const refresh = useCallback(() => setSaves(readSavedLists()), []);
  // Keep the count right when another tab saves or deletes a list.
  useEffect(() => {
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [refresh]);
  return [saves, refresh] as const;
}
