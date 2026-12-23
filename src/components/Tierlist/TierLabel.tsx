import type { CSSProperties, KeyboardEvent } from "react";
import { ButtonBase } from "@mui/material";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUp from "@mui/icons-material/KeyboardArrowUp";
import { tierTextColor } from "./constants";

interface Props {
  name: string;
  color: string;
  position: number;
  count: number;
  onRename: () => void;
  onMove: (offset: number) => void;
}

// Renames on click, and reorders the row by dragging or with the arrow keys.
const TierLabel = ({
  name,
  color,
  position,
  count,
  onRename,
  onMove,
}: Props) => {
  const textColor = tierTextColor(color);
  const reorderProps = count > 1 && {
    "data-tier-handle": "",
    "aria-keyshortcuts": "ArrowUp ArrowDown",
    "aria-description": `Position ${position} of ${count}. Use the up and down arrow keys to reorder.`,
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const handle = event.currentTarget;
      onMove(event.key === "ArrowUp" ? -1 : 1);
      requestAnimationFrame(() => handle.focus());
    },
  };

  return (
    <ButtonBase
      data-ui="tier-label"
      data-short={name.length <= 3}
      style={{ "--letters": name.length } as CSSProperties}
      aria-label={`Rename tier ${name}`}
      {...reorderProps}
      disableRipple
      onClick={onRename}
      sx={{
        flex: "0 0 var(--image-tile-size)",
        backgroundColor: color,
        borderRadius: "11px 0 0 11px",
        padding: "var(--tier-label-padding) 4px",
        color: textColor,
        fontSize: name.length <= 3 ? 28 : 15,
        fontWeight: 800,
        lineHeight: 1.15,
        overflowWrap: "anywhere",
        "& > svg": {
          position: "absolute",
          fontSize: 18,
          color: textColor,
          opacity: 0.42,
          pointerEvents: "none",
          transition: "opacity 150ms, transform 150ms",
        },
        "&[data-tier-handle]": {
          cursor: "grab",
          touchAction: "none",
          transition: "filter 150ms, box-shadow 150ms",
          "&:hover, &:focus-visible": {
            filter: "brightness(1.08)",
            boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.65)",
            "& > svg": { opacity: 0.75 },
            "@media (prefers-reduced-motion: no-preference)": {
              "& > svg:first-child": { transform: "translateY(-2px)" },
              "& > svg:last-child": { transform: "translateY(2px)" },
            },
          },
          "&:active": { cursor: "grabbing", filter: "brightness(0.92)" },
        },
        "&:focus-visible": { outline: "2px solid white" },
      }}
    >
      {position > 1 && <KeyboardArrowUp data-tier-control="" sx={{ top: 1 }} />}
      <span>{name}</span>
      {position < count && (
        <KeyboardArrowDown data-tier-control="" sx={{ bottom: 1 }} />
      )}
    </ButtonBase>
  );
};

export default TierLabel;
