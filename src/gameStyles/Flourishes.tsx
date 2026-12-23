import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { BoardTier } from "../components/Tierlist/boardReducer";
import type { CardDetails } from "../components/Tierlist/useRoster";
import type { GameStyle } from "./gameStyle";

interface Props {
  style: GameStyle;
  board: RefObject<HTMLDivElement | null>;
  tiers: BoardTier[];
  details?: (id: number) => CardDetails | undefined;
}

interface Burst {
  id: number;
  characterId: number;
  box: { left: number; top: number; width: number; height: number };
}

// Welcomes one character into the top tier the way the game would. Loading a
// save or reordering the tiers moves many at once, which stays quiet.
export default function Flourishes({ style, board, tiers, details }: Props) {
  const { Flourish, flourishTime } = style;
  const top = tiers[0];
  const previous = useRef({ id: top?.id, items: top?.items });
  const [burst, setBurst] = useState<Burst>();

  useEffect(() => {
    const before = previous.current;
    previous.current = { id: top?.id, items: top?.items };
    if (!top || before.id !== top.id || before.items === top.items) return;
    const known = new Set(before.items?.map(({ id }) => id));
    const added = top.items.filter(({ id }) => !known.has(id));
    if (added.length !== 1) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [{ id: characterId }] = added;
    // The tile settles in its place first.
    const frame = requestAnimationFrame(() => {
      const box = board.current
        ?.querySelector(`[data-character-id="${characterId}"]`)
        ?.getBoundingClientRect();
      if (!box) return;
      setBurst((last) => ({
        id: (last?.id ?? 0) + 1,
        characterId,
        box: {
          left: box.left + scrollX,
          top: box.top + scrollY,
          width: box.width,
          height: box.height,
        },
      }));
    });
    return () => cancelAnimationFrame(frame);
  }, [top, board]);

  const burstId = burst?.id;
  useEffect(() => {
    if (!burstId) return;
    const timer = setTimeout(() => setBurst(undefined), flourishTime);
    return () => clearTimeout(timer);
  }, [burstId, flourishTime]);

  if (!burst) return null;
  return createPortal(
    <div
      key={burst.id}
      className="gameFlourish"
      data-flourish={style.key}
      aria-hidden="true"
      style={burst.box}
    >
      <Flourish rarity={details?.(burst.characterId)?.rarity} />
    </div>,
    document.body,
  );
}
