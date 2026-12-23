import { useLayoutEffect, useRef, type Ref } from "react";
import { createPortal } from "react-dom";
import { Button } from "@mui/material";
import Bookmark from "@mui/icons-material/Bookmark";
import BookmarkBorder from "@mui/icons-material/BookmarkBorder";
import type { Board } from "../Tierlist/boardReducer";
import styles from "./SavedListsButton.module.css";

// A list that was just saved for the first time.
export interface NewList {
  id: number;
  tiers: Board["tiers"];
  // The middle of the Save button, where the list sets off from.
  from: { x: number; y: number };
}

interface Props {
  // The masthead's space for page buttons, once it is on screen.
  container: HTMLElement | null;
  ref?: Ref<HTMLButtonElement>;
  count: number;
  added?: NewList;
  onClick: () => void;
}

// A tiny copy of the ranking that flies from Save into the count.
function FlyingList({ tiers, from }: NewList) {
  const el = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const style = el.current?.style;
    const slot = el.current?.parentElement?.getBoundingClientRect();
    if (!style || !slot) return;
    style.setProperty("--x", `${from.x - (slot.left + slot.right) / 2}px`);
    style.setProperty("--y", `${from.y - (slot.top + slot.bottom) / 2}px`);
  }, [from]);
  return (
    <span ref={el} className={styles.flight} aria-hidden="true">
      <span className={styles.card}>
        {tiers.slice(0, 5).map(({ id, color, items }) => (
          <span key={id}>
            <i style={{ background: color }} />
            {items.slice(0, 4).map((item) => (
              <b key={item.id} />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

export default function SavedListsButton({
  container,
  ref,
  count,
  added,
  onClick,
}: Props) {
  if (!container) return null;
  return createPortal(
    <Button
      ref={ref}
      className="savedButton"
      startIcon={count > 0 ? <Bookmark /> : <BookmarkBorder />}
      aria-label={`Saved lists (${count})`}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <span className="savedLabel">
        Saved<span> lists</span>
      </span>
      {count > 0 && (
        // A new key plays the arrival again for each new list.
        <span key={added?.id} className={styles.slot}>
          <span
            className={`savedCount ${styles.count}`}
            data-arriving={added && (count > 1 ? "next" : "first")}
          >
            {added && count > 1 && (
              <span className={styles.previous} aria-hidden="true">
                {count - 1}
              </span>
            )}
            <span>{count}</span>
          </span>
          {added && <FlyingList {...added} />}
        </span>
      )}
    </Button>,
    container,
  );
}
