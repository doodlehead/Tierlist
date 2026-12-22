import { useContext, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Collapse, Drawer, IconButton, Skeleton } from "@mui/material";
import { getContrastRatio } from "@mui/material/styles";
import Close from "@mui/icons-material/Close";
import DeleteOutline from "@mui/icons-material/DeleteOutlineOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import AppContext from "../contexts/AppContext";
import { getTitleInfo } from "../utils/media";
import type { Board } from "./Tierlist/boardReducer";
import {
  deleteSavedList,
  restoreSavedList,
  type SavedList,
} from "./Tierlist/savedLists";
import {
  loadBoard,
  storageErrorMessage,
  type SaveInfo,
} from "./Tierlist/storage";
import styles from "./SavedLists.module.css";

export interface ResumedList {
  mediaId: string;
  title: string;
  initial: Board;
  anime: boolean;
  info?: SaveInfo;
}

interface PanelProps {
  saves: SavedList[];
  onResume: (list: ResumedList) => void;
  onChange: () => void;
  onClose: () => void;
}

function timeAgo(savedAt: string) {
  const date = new Date(savedAt);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 60) return relative.format(-minutes, "minute");
  if (minutes < 60 * 24)
    return relative.format(-Math.floor(minutes / 60), "hour");
  const days = Math.floor(minutes / (60 * 24));
  if (days < 7) return relative.format(-days, "day");
  return date.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

function progress({ tiers, unranked }: Board) {
  const ranked = tiers.reduce((sum, tier) => sum + tier.items.length, 0);
  const total = ranked + unranked.length;
  if (!ranked) return `None of ${total} ranked`;
  return unranked.length
    ? `${ranked} of ${total} ranked`
    : `All ${total} ranked`;
}

function BoardPreview({ board }: { board: Board }) {
  const tiers = board.tiers.filter((tier) => tier.items.length);
  if (!tiers.length)
    return <p className={styles.note}>Nothing ranked in this list yet.</p>;
  return (
    <dl className={styles.preview}>
      {tiers.map(({ id, name, color, items }) => (
        <div key={id}>
          <dt
            style={{
              background: color,
              color:
                getContrastRatio(color, "#121926") < 4.5 ? "white" : "#121926",
            }}
          >
            {name}
          </dt>
          <dd>
            {items.map((item) => (
              <img
                key={item.id}
                src={item.imageUrl}
                alt={item.name}
                title={item.name}
                loading="lazy"
              />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function SavedRow({
  list,
  restored,
  onResume,
  onDelete,
}: {
  list: SavedList;
  restored: boolean;
  onResume: PanelProps["onResume"];
  onDelete: (title: string) => void;
}) {
  const { setMessage } = useContext(AppContext);
  const [open, setOpen] = useState(false);
  const previewId = useId();
  const { board, lookup, mediaId, kind } = list;
  const found = useQuery({
    queryKey: ["title-info", mediaId],
    queryFn: ({ signal }) => getTitleInfo(lookup!.type, lookup!.id, signal),
    enabled: !list.title && !!lookup,
    staleTime: Infinity,
  });
  // Don't hold up Resume while a failed lookup retries.
  const naming = found.isLoading && !found.failureCount;
  const info: SaveInfo | undefined = list.title
    ? { title: list.title, imageUrl: list.imageUrl }
    : found.data;
  const title = info?.title ?? `Untitled ${kind} list`;
  // Collections have no cover of their own. Their top pick stands in.
  const cover =
    info?.imageUrl ??
    (board && [
      ...board.tiers.flatMap((tier) => tier.items),
      ...board.unranked,
    ])?.[0]?.imageUrl;

  const resume = () => {
    try {
      const initial = loadBoard(mediaId);
      if (initial)
        onResume({ mediaId, title, initial, info, anime: list.anime });
      else
        setMessage?.({
          text: "This save is no longer available.",
          severity: "warning",
        });
    } catch (error) {
      setMessage?.({ text: storageErrorMessage(error), severity: "error" });
    }
  };

  return (
    <li>
      <div className={styles.row}>
        <span className={styles.cover}>
          {cover && (
            <img
              src={cover}
              alt=""
              onError={(event) => (event.currentTarget.hidden = true)}
            />
          )}
        </span>
        <div className={styles.details}>
          <h3>{naming ? <Skeleton width="70%" /> : title}</h3>
          <p>
            {kind}
            {board && ` · ${progress(board)}`}
          </p>
          {list.savedAt && <p>Saved {timeAgo(list.savedAt)}</p>}
          {list.error && <p className={styles.error}>{list.error}</p>}
        </div>
        <div className={styles.actions}>
          {board && (
            <>
              <Button
                variant="outlined"
                aria-label={`Resume ${title}`}
                disabled={naming}
                onClick={resume}
              >
                Resume
              </Button>
              <Button
                aria-label={`Preview ${title}`}
                aria-expanded={open}
                aria-controls={previewId}
                endIcon={
                  <ExpandMore className={styles.chevron} data-open={open} />
                }
                onClick={() => setOpen(!open)}
              >
                Preview
              </Button>
            </>
          )}
          <IconButton
            aria-label={`Delete ${title}`}
            title="Delete"
            autoFocus={restored}
            onClick={() => onDelete(title)}
          >
            <DeleteOutline />
          </IconButton>
        </div>
      </div>
      {board && (
        <Collapse id={previewId} in={open} timeout={200}>
          {open && <BoardPreview board={board} />}
        </Collapse>
      )}
    </li>
  );
}

function SavedPanel({ saves, onResume, onChange, onClose }: PanelProps) {
  const { setMessage } = useContext(AppContext);
  // Rows keep their place while the panel is open, so Undo appears where the
  // deleted list was.
  const [rows] = useState(saves);
  const [deleted, setDeleted] = useState<Record<string, string>>({});
  const [restored, setRestored] = useState<string>();
  const [status, setStatus] = useState("");

  const attempt = (action: () => void) => {
    try {
      action();
      onChange();
      return true;
    } catch (error) {
      setMessage?.({ text: storageErrorMessage(error), severity: "error" });
      return false;
    }
  };

  return (
    <>
      <header className={styles.header}>
        <div>
          <h2 id="saved-lists-title">Saved lists</h2>
          <p>Kept in this browser only.</p>
        </div>
        <IconButton aria-label="Close saved lists" onClick={onClose}>
          <Close />
        </IconButton>
      </header>
      <p role="status" className={styles.status}>
        {status}
      </p>
      {rows.length ? (
        <ul className={styles.list}>
          {rows.map((list) => {
            const name = deleted[list.mediaId];
            return name ? (
              <li key={list.mediaId} className={styles.deleted}>
                <span>Deleted {name}</span>
                <Button
                  autoFocus
                  aria-label={`Undo deleting ${name}`}
                  onClick={() => {
                    if (!attempt(() => restoreSavedList(list))) return;
                    setDeleted({ ...deleted, [list.mediaId]: "" });
                    setRestored(list.mediaId);
                    setStatus(`Restored ${name}`);
                  }}
                >
                  Undo
                </Button>
              </li>
            ) : (
              <SavedRow
                key={list.mediaId}
                list={list}
                restored={restored === list.mediaId}
                onResume={onResume}
                onDelete={(title) => {
                  if (!attempt(() => deleteSavedList(list))) return;
                  setDeleted({ ...deleted, [list.mediaId]: title });
                  setStatus(`Deleted ${title}`);
                }}
              />
            );
          })}
        </ul>
      ) : (
        <div className={styles.empty}>
          <h3>No saved lists yet</h3>
          <p>
            Pick a title, rank a few favorites, then choose Save. Your list will
            be here when you come back.
          </p>
          <Button variant="outlined" onClick={onClose}>
            Pick a title
          </Button>
        </div>
      )}
    </>
  );
}

export default function SavedLists({
  open,
  ...props
}: PanelProps & { open: boolean }) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={props.onClose}
      slotProps={{
        paper: {
          className: styles.panel,
          role: "dialog",
          "aria-modal": true,
          "aria-labelledby": "saved-lists-title",
        },
      }}
    >
      <SavedPanel {...props} />
    </Drawer>
  );
}
