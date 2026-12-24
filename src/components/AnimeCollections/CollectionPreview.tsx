import { useRef, useState, type KeyboardEvent } from "react";
import {
  Alert,
  Button,
  Dialog,
  IconButton,
  LinearProgress,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import Search from "@mui/icons-material/Search";
import Star from "@mui/icons-material/Star";
import type { AnimePreviewItem } from "../../utils/animeTitles";
import styles from "./CollectionPreview.module.css";

interface Props {
  title: string;
  count?: string;
  // How many titles there will be once every page has loaded.
  total?: number;
  // Shows each title's place in the list.
  ranked?: boolean;
  items: AnimePreviewItem[];
  loading: boolean;
  onRetry?: () => void;
  action: string;
  onChoose: () => void;
  onClose: () => void;
}

const facts = ({ format, premiere, episodes }: AnimePreviewItem) =>
  [
    format,
    premiere,
    episodes && format !== "Movie"
      ? `${episodes} ${episodes === 1 ? "episode" : "episodes"}`
      : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

export default function CollectionPreview({
  title,
  count,
  total = 0,
  ranked,
  items,
  loading,
  onRetry,
  action,
  onChoose,
  onClose,
}: Props) {
  const [search, setSearch] = useState("");
  const [pickedId, setPickedId] = useState<AnimePreviewItem["id"]>();
  const wall = useRef<HTMLDivElement>(null);

  const query = search.trim().toLowerCase();
  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(query),
  );
  const isPicked = (item: AnimePreviewItem) => item.id === pickedId;
  const picked: AnimePreviewItem | undefined =
    matches.find(isPicked) ?? matches[0] ?? items.find(isPicked) ?? items[0];

  // The last pick stays underneath while the new one fades in.
  const [layers, setLayers] = useState(picked ? [picked] : []);
  if (picked && picked.id !== layers[layers.length - 1]?.id)
    setLayers([...layers.slice(-1), picked]);

  const place = (item: AnimePreviewItem) => items.indexOf(item) + 1;

  const describe = (item: AnimePreviewItem) =>
    [
      ranked && `Number ${place(item)}`,
      facts(item),
      item.genres?.join(", "),
      item.score != null && `Score ${item.score} out of 10`,
    ]
      .filter(Boolean)
      .join(". ");

  const moveFocus = (event: KeyboardEvent) => {
    const buttons = [...wall.current!.querySelectorAll("button")];
    const current = buttons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    if (current < 0) return;
    const columns = buttons.filter(
      (button) => button.offsetTop === buttons[0].offsetTop,
    ).length;
    const targets: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      ArrowDown: current + columns,
      ArrowUp: current - columns,
      Home: 0,
      End: buttons.length - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    buttons[targets[event.key]]?.focus();
  };

  return (
    <Dialog
      open
      maxWidth={false}
      className={styles.preview}
      data-many={total > 30}
      aria-labelledby="preview-title"
      onClose={onClose}
    >
      <div className={styles.title} id="preview-title">
        <h2>{title}</h2> {count && <span>{count}</span>}
      </div>
      <label className={styles.find}>
        <Search fontSize="small" />
        <input
          type="search"
          aria-label="Find a title"
          placeholder="Find a title"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            wall.current?.scrollTo(0, 0);
          }}
        />
      </label>
      <IconButton className={styles.close} aria-label="Close" onClick={onClose}>
        <Close />
      </IconButton>
      <section className={styles.panel} aria-label="Title details">
        {picked && (
          <>
            <div className={styles.wash} aria-hidden="true">
              {layers.map((item) => (
                <img key={item.id} src={item.imageUrl} alt="" />
              ))}
            </div>
            <div className={styles.cover}>
              {layers.map((item) => (
                // The small cover is already loaded, so it stands in until the
                // large one arrives, or if it never does.
                <div
                  key={item.id}
                  style={{
                    backgroundImage: `url(${JSON.stringify(item.imageUrl)})`,
                  }}
                >
                  <img
                    src={item.largeImageUrl ?? item.imageUrl}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                    }}
                  />
                </div>
              ))}
            </div>
            <div className={styles.info}>
              <h3 title={picked.name} data-long={picked.name.length > 26}>
                {ranked && <b>{place(picked)}</b>} <span>{picked.name}</span>
              </h3>
              <p>{facts(picked)}</p>
              <p>{picked.genres?.join(", ")}</p>
              <div className={styles.score}>
                {picked.score != null && (
                  <span
                    role="img"
                    aria-label={`Score ${picked.score} out of 10`}
                  >
                    <Star fontSize="inherit" /> {picked.score.toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </section>
      <div className={styles.titles}>
        {loading && (
          <LinearProgress
            className={styles.progress}
            aria-label="Loading remaining anime"
          />
        )}
        {onRetry && (
          <Alert
            severity="warning"
            action={<Button onClick={onRetry}>Retry</Button>}
          >
            Some titles could not be loaded.
          </Alert>
        )}
        <div role="status" className={styles.status}>
          {matches.length
            ? null
            : loading
              ? "Searching the remaining titles…"
              : onRetry
                ? "No matches among loaded titles"
                : "No matching titles"}
        </div>
        <div
          className={styles.wall}
          ref={wall}
          role="group"
          aria-label="Anime titles"
          onKeyDown={moveFocus}
        >
          {matches.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.name}
              aria-description={describe(item)}
              aria-pressed={item === picked}
              tabIndex={item === picked ? 0 : -1}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setPickedId(item.id);
              }}
              onFocus={() => setPickedId(item.id)}
              onClick={() => setPickedId(item.id)}
            >
              <img loading="lazy" src={item.imageUrl} alt="" />
            </button>
          ))}
        </div>
      </div>
      <div className={styles.footer}>
        <Button variant="contained" onClick={onChoose}>
          {action}
        </Button>
      </div>
    </Dialog>
  );
}
