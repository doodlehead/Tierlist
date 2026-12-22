import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  LinearProgress,
  TextField,
  Tooltip,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import GridView from "@mui/icons-material/GridView";
import ViewList from "@mui/icons-material/ViewList";
import Star from "@mui/icons-material/Star";
import type { AnimePreviewItem } from "../../utils/animeTitles";
import type { CharacterDragItem } from "../../utils/common";

interface Props {
  title: string;
  items: AnimePreviewItem[];
  loading: boolean;
  onRetry?: () => void;
  action: string;
  onChoose: () => void;
  onClose: () => void;
}

function PreviewPoster({ item }: { item: CharacterDragItem }) {
  const caption = useRef<HTMLElement>(null);
  const [longTitle, setLongTitle] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const label = caption.current;
    if (!label) return;
    const observer = new ResizeObserver(() => {
      const truncated = label.scrollHeight > label.clientHeight;
      setLongTitle(truncated);
      if (!truncated) setOpen(false);
    });
    observer.observe(label);
    return () => observer.disconnect();
  }, [item.name]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    };
    const grid = caption.current?.closest(".posterGrid");
    grid?.addEventListener("scroll", close);
    document.addEventListener("keydown", dismiss, true);
    document.addEventListener("pointerdown", close, true);
    return () => {
      grid?.removeEventListener("scroll", close);
      document.removeEventListener("keydown", dismiss, true);
      document.removeEventListener("pointerdown", close, true);
    };
  }, [open]);

  return (
    <figure>
      <img loading="lazy" src={item.imageUrl} alt="" />
      {longTitle && (
        <Tooltip
          title={item.name}
          arrow
          placement="top"
          open={open}
          onOpen={() => setOpen(true)}
          onClose={() => setOpen(false)}
          disableHoverListener
          disableInteractive
          disableTouchListener
          slotProps={{
            tooltip: {
              sx: { maxWidth: "min(280px, 85vw)", fontSize: 14, p: 1.25 },
            },
          }}
        >
          <button
            type="button"
            aria-label={item.name}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setOpen(true);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setOpen(false);
            }}
            onClick={() => setOpen(true)}
          />
        </Tooltip>
      )}
      <figcaption ref={caption}>{item.name}</figcaption>
    </figure>
  );
}

function PreviewRow({ item }: { item: AnimePreviewItem }) {
  const details = [
    item.format,
    item.premiere,
    item.episodes && item.format !== "Movie"
      ? item.episodes + (item.episodes === 1 ? " episode" : " episodes")
      : null,
  ].filter(Boolean);

  return (
    <li>
      <img loading="lazy" src={item.imageUrl} alt="" />
      <div>
        <strong>{item.name}</strong>
        {details.length > 0 && <div>{details.join(" · ")}</div>}
        {!!item.genres?.length && <div>{item.genres.join(", ")}</div>}
      </div>
      {item.score != null && (
        <span
          className="previewScore"
          aria-label={`Score ${item.score} out of 10`}
        >
          <Star fontSize="inherit" /> {item.score.toFixed(2)}
        </span>
      )}
    </li>
  );
}

const previewViewKey = "tierlist-collection-preview-view";

export default function CollectionPreview({
  title,
  items,
  loading,
  onRetry,
  action,
  onChoose,
  onClose,
}: Props) {
  const [list, setList] = useState(() => {
    try {
      return localStorage.getItem(previewViewKey) === "list";
    } catch {
      return false;
    }
  });
  const [search, setSearch] = useState("");

  function chooseView(showList: boolean) {
    setList(showList);
    try {
      localStorage.setItem(previewViewKey, showList ? "list" : "card");
    } catch {
      // The toggle still works when browser storage is blocked.
    }
  }

  const query = search.trim().toLowerCase();
  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(query),
  );
  return (
    <Dialog
      open
      fullWidth
      maxWidth="md"
      className="previewDialog"
      aria-labelledby="preview-title"
      onClose={onClose}
    >
      <div className="collectionPreview">
        <div className="previewTools">
          <h3 id="preview-title">{title}</h3>
          <div className="previewControls">
            <TextField
              type="search"
              size="small"
              label="Find a title"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div
              className="previewViews"
              role="group"
              aria-label="Preview layout"
            >
              <Tooltip title="Card view">
                <button
                  type="button"
                  aria-pressed={!list}
                  onClick={() => chooseView(false)}
                >
                  <GridView fontSize="small" />
                </button>
              </Tooltip>
              <Tooltip title="List view">
                <button
                  type="button"
                  aria-pressed={list}
                  onClick={() => chooseView(true)}
                >
                  <ViewList />
                </button>
              </Tooltip>
            </div>
          </div>
          <Button startIcon={<Close />} onClick={onClose}>
            Close
          </Button>
        </div>
        {loading && <LinearProgress aria-label="Loading remaining anime" />}
        {onRetry && (
          <Alert
            severity="warning"
            action={<Button onClick={onRetry}>Retry</Button>}
          >
            Some titles could not be loaded.
          </Alert>
        )}
        <div role="status">
          {matches.length
            ? null
            : loading
              ? "Searching the remaining titles…"
              : onRetry
                ? "No matches among loaded titles"
                : "No matching titles"}
        </div>
        <div
          className={list ? "posterList" : "posterGrid"}
          key={query}
          tabIndex={0}
          role="region"
          aria-label="Anime titles"
        >
          {list ? (
            <ul>
              {matches.map((item) => (
                <PreviewRow key={item.id} item={item} />
              ))}
            </ul>
          ) : (
            matches.map((item) => <PreviewPoster key={item.id} item={item} />)
          )}
        </div>
      </div>
      <div className="previewFooter">
        <Button variant="contained" onClick={onChoose}>
          {action}
        </Button>
      </div>
    </Dialog>
  );
}
