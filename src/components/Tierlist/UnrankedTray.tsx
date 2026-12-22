import { useEffect, useRef, useState } from "react";
import { ReactSortable } from "react-sortablejs";
import Button from "@mui/material/Button";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import type { CharacterDragItem } from "../../utils/common";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import { characterDragOptions } from "./constants";
import styles from "./Tierlist.module.css";

interface Props {
  items: CharacterDragItem[];
  anime: boolean;
  onChange: (items: CharacterDragItem[]) => void;
  onQuickAssign: (target: QuickAssignTarget) => void;
}

const UnrankedTray = ({ items, anime, onChange, onQuickAssign }: Props) => {
  const tray = useRef<HTMLElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const pool = tray.current?.querySelector("#unranked");
    if (!pool) return;
    const observer = new ResizeObserver(() =>
      setOverflow(pool.scrollHeight > pool.clientHeight),
    );
    observer.observe(pool);
    return () => observer.disconnect();
  }, [items.length]);

  const toggle = () => {
    const section = tray.current;
    // Keep the tray in view when collapsing from deep in the page.
    if (expanded && section && section.getBoundingClientRect().top < 0) {
      section.scrollIntoView({ block: "start" });
    }
    setExpanded(!expanded);
  };

  const expandLabel = `Show all unranked ${anime ? "anime" : "characters"}`;
  const hint = items.length
    ? `Drag or select a ${anime ? "cover" : "portrait"} to rank it.`
    : "All ranked. Drag here to unrank.";

  return (
    <section ref={tray} className={styles.tray} data-expanded={expanded}>
      <div className={styles.trayHeader}>
        <h2>
          Unranked <span aria-live="polite">{items.length}</span>
          {overflow && <small data-tier-control="">Scroll for more</small>}
        </h2>
        {(overflow || expanded) && (
          <Button
            className={styles.expandTray}
            data-tier-control=""
            size="small"
            aria-label={expanded ? "Collapse unranked tray" : expandLabel}
            aria-controls="unranked"
            aria-expanded={expanded}
            endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
            onClick={toggle}
          >
            {expanded ? "Collapse" : "Show all"}
          </Button>
        )}
        <p data-tier-control="">{hint}</p>
      </div>
      <ReactSortable
        id="unranked"
        {...characterDragOptions}
        list={items}
        setList={(next, sortable) => {
          // ReactSortable also calls setList during construction, before mount.
          if (sortable) onChange(next);
        }}
        className={styles.unrankedList}
      >
        {items.map((char) => (
          <CharacterTile
            char={char}
            key={char.id}
            onQuickAssign={onQuickAssign}
          />
        ))}
      </ReactSortable>
    </section>
  );
};

export default UnrankedTray;
