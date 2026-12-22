import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, RefObject } from "react";
import DragIndicator from "@mui/icons-material/DragIndicator";
import styles from "./Tierlist.module.css";

const minWidth = 232;
const defaultWidth = 312;
const keyboardStep = 24;

const TrayResizeHandle = ({
  workspace,
}: {
  workspace: RefObject<HTMLDivElement | null>;
}) => {
  const [maxWidth, setMaxWidth] = useState(defaultWidth);
  const [preferredWidth, setPreferredWidth] = useState(defaultWidth);
  const width = Math.min(preferredWidth, maxWidth);
  const drag = useRef({ x: 0, width });

  useEffect(() => {
    const element = workspace.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      // Reserve at least 45% of the workspace for the tiers and gutter.
      setMaxWidth(
        Math.max(minWidth, Math.floor(entry.contentRect.width * 0.55)),
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [workspace]);

  useLayoutEffect(() => {
    workspace.current?.style.setProperty("--tray-width", `${width}px`);
  }, [width, workspace]);

  const resize = (nextWidth: number) =>
    setPreferredWidth(
      Math.min(maxWidth, Math.max(minWidth, Math.round(nextWidth))),
    );

  const resizeWithKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowLeft":
        resize(width + keyboardStep);
        break;
      case "ArrowRight":
        resize(width - keyboardStep);
        break;
      case "Home":
        resize(minWidth);
        break;
      case "End":
        resize(maxWidth);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div
      className={styles.trayResize}
      data-tier-control=""
      role="separator"
      tabIndex={0}
      aria-label="Resize unranked tray"
      aria-controls="unranked"
      aria-orientation="vertical"
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={width}
      aria-valuetext={`${width} pixels wide`}
      onKeyDown={resizeWithKeyboard}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, width };
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          resize(drag.current.width + drag.current.x - event.clientX);
        }
      }}
    >
      <DragIndicator className={styles.trayGrip} />
    </div>
  );
};

export default TrayResizeHandle;
