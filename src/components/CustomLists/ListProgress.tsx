import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@mui/material";
import { capitalize } from "../../utils/common";
import type { ListProgress as Progress } from "../../utils/customLists";
import { isLogo } from "../../utils/wikipedia";
import PickedTransition from "../PickedTransition";
import styles from "./ListProgress.module.css";

const slowAfter = 5000;
// A list made before opens sooner than this, and needs no room.
const settleAfter = 120;

interface Props extends Progress {
  category: string;
  pick: string;
  // Someone chose an idea, which this replaces, so its focus has to go somewhere.
  takeFocus: boolean;
  onCancel: () => void;
}

interface FrameProps {
  name: string;
  imageUrl?: string;
  // Its place among the names that arrived together, which land one by one.
  order: number;
}

// Shows a name's first letter until its picture has loaded, or for good when it
// has none.
function Frame({ name, imageUrl, order }: FrameProps) {
  // Changing a delay would restart the animation, so keep the first one.
  const [delay] = useState(() => `${Math.min(order, 14) * 35}ms`);
  const [loaded, setLoaded] = useState(false);
  const [letter] = /[\p{L}\p{N}]/u.exec(name) ?? "";
  return (
    <figure style={{ animationDelay: delay }}>
      <div className={styles.frame}>
        <b>{letter?.toUpperCase()}</b>
        {imageUrl && (
          <img
            alt=""
            src={imageUrl}
            data-loaded={loaded}
            data-logo={isLogo(imageUrl) || undefined}
            onLoad={() => setLoaded(true)}
          />
        )}
      </div>
      <figcaption>{name}</figcaption>
    </figure>
  );
}

const scrollBehavior = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

// An album page that fills up while a list is written, then becomes the board's
// unranked tray.
export default function ListProgress({
  category,
  pick,
  names,
  pictures,
  finished,
  takeFocus,
  onCancel,
}: Props) {
  const count = names.length;
  const [arrivals, setArrivals] = useState({ from: 0, count });
  if (arrivals.count !== count) setArrivals({ from: arrivals.count, count });

  // Nothing new for a while. Another name makes this out of date.
  const [quietAt, setQuietAt] = useState<number>();
  const quiet = quietAt === count;
  useEffect(() => {
    const timer = setTimeout(() => setQuietAt(count), slowAfter);
    return () => clearTimeout(timer);
  }, [count, finished]);

  const cancel = useRef<HTMLButtonElement>(null);
  const focusCancel = useRef(takeFocus);
  useLayoutEffect(() => {
    if (focusCancel.current) cancel.current?.focus({ preventScroll: true });
  }, []);

  // Fills the window from wherever the page starts, so the window can stay still.
  const section = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const { top = 0 } = page.current?.getBoundingClientRect() ?? {};
    page.current?.style.setProperty("--top", `${Math.max(top, 74)}px`);
    // Only moves when the page starts above the window or barely fits.
    const timer = setTimeout(
      () =>
        section.current?.scrollIntoView({
          block: "nearest",
          behavior: scrollBehavior(),
        }),
      settleAfter,
    );
    return () => clearTimeout(timer);
  }, []);

  // Follows the newest row inside the page, unless someone scrolls back up.
  const follow = useRef({ on: true, top: 0, height: 0 });
  useLayoutEffect(() => {
    const { scrollHeight = 0 } = page.current ?? {};
    if (scrollHeight === follow.current.height) return;
    follow.current.height = scrollHeight;
    if (follow.current.on)
      page.current?.scrollTo({ top: scrollHeight, behavior: scrollBehavior() });
  }, [count]);

  return (
    <section ref={section} className={styles.album}>
      <div className="galleryTitle">
        <h2>
          {capitalize(category)}
          {count > 0 && (
            <span className={styles.count} aria-hidden="true">
              {count}
            </span>
          )}
        </h2>
        <Button ref={cancel} onClick={onCancel}>
          Cancel
        </Button>
      </div>
      <p className="srOnly" role="status">
        {quiet
          ? "This is taking longer than usual. Still trying…"
          : finished
            ? `Found ${count}. Adding pictures…`
            : `Making your list of ${category.toLowerCase()}…`}
      </p>
      <PickedTransition name={pick}>
        <div
          ref={page}
          className={styles.page}
          aria-hidden="true"
          // Browsers put scrolling areas in the tab order, even hidden ones.
          tabIndex={-1}
          onWheel={({ currentTarget, deltaY }) => {
            if (deltaY >= 0 || !follow.current.on) return;
            follow.current.on = false;
            // Stops a move in progress, which would ignore the wheel.
            const { scrollTop } = currentTarget;
            currentTarget.scrollTo({ top: scrollTop, behavior: "instant" });
          }}
          onScroll={({ currentTarget }) => {
            const { scrollTop, scrollHeight, clientHeight } = currentTarget;
            if (scrollTop < follow.current.top) follow.current.on = false;
            // Back at the newest row.
            else if (scrollHeight - clientHeight - scrollTop < 8)
              follow.current.on = true;
            follow.current.top = scrollTop;
          }}
        >
          {names.map((name, index) => (
            <Frame
              key={name}
              name={name}
              imageUrl={pictures.get(name)?.imageUrl}
              order={index - arrivals.from}
            />
          ))}
          {!finished && (
            <figure className={styles.next}>
              <div className={styles.frame} />
              <figcaption>
                {quiet ? "Still trying…" : !count && "Writing…"}
              </figcaption>
            </figure>
          )}
        </div>
      </PickedTransition>
    </section>
  );
}
