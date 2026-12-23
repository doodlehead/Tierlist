import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@mui/material";
import { capitalize } from "../../utils/common";
import type { ListProgress as Progress } from "../../utils/customLists";
import { isLogo } from "../../utils/wikipedia";
import PickedTransition from "../PickedTransition";
import styles from "./ListProgress.module.css";

const slowAfter = 5000;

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

  // Follows the newest row, first down the window and then inside the page.
  const section = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  const [scrolled, setScrolled] = useState(false);
  useLayoutEffect(() => {
    if (!page.current) return;
    const { scrollHeight, clientHeight } = page.current;
    if (scrollHeight === height.current) return;
    height.current = scrollHeight;
    const behavior = scrollBehavior();
    section.current?.scrollIntoView({ block: "nearest", behavior });
    if (scrollHeight > clientHeight) {
      setScrolled(true);
      page.current.scrollTo({ top: scrollHeight, behavior });
    }
  }, [count]);

  return (
    <section ref={section} className={styles.album}>
      <div className="galleryTitle">
        <h2>{capitalize(category)}</h2>
        <Button autoFocus={takeFocus} onClick={onCancel}>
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
          data-scrolled={scrolled}
          aria-hidden="true"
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
