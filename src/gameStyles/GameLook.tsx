import { useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { useGameStyle } from "./useGameStyle";

// Gives the page a gacha game's look, from its address until its board closes.
// It stays apart from the board, so the page has the look while that loads.
export default function GameLook({ mediaId }: { mediaId?: string }) {
  const { key, Backdrop } = useGameStyle(mediaId) ?? {};

  // Dialogs and menus sit outside the board, so the whole page takes the look.
  useLayoutEffect(() => {
    if (!key) return;
    const root = document.documentElement;
    root.dataset.game = key;
    return () => {
      delete root.dataset.game;
    };
  }, [key]);

  return (
    Backdrop &&
    createPortal(
      <div className="gameBackdrop" aria-hidden="true">
        <Backdrop />
      </div>,
      document.body,
    )
  );
}
