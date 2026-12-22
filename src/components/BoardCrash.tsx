import { useEffect, useState } from "react";
import { loadDraft } from "../saves/drafts";
import { CrashAlert } from "./ErrorBoundary";

interface Props {
  mediaId: string;
  // Whether this message is standing in for the board.
  onCrashed: (crashed: boolean) => void;
}

export default function BoardCrash({ mediaId, onCrashed }: Props) {
  const [draft] = useState(() => loadDraft(mediaId));
  useEffect(() => {
    onCrashed(true);
    return () => onCrashed(false);
  }, [onCrashed]);
  return (
    <CrashAlert>
      This board could not be shown. Check your connection and reload the page.
      {draft && " Your unsaved changes are kept in this browser."}
    </CrashAlert>
  );
}
