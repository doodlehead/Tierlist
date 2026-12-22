import { useId, useState } from "react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Button, Collapse, IconButton, Skeleton } from "@mui/material";
import DeleteOutline from "@mui/icons-material/DeleteOutlineOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { getTitleInfo } from "../../utils/media";
import type { Board } from "../Tierlist/boardReducer";
import { tierTextColor } from "../Tierlist/constants";
import type { SavedList } from "../../saves/savedLists";
import type { Ranking, SaveInfo } from "../../saves/storage";
import { useResumeSave } from "../../saves/useResumeSave";
import styles from "./SavedLists.module.css";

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

const topPick = ({ tiers, unranked }: Board) =>
  tiers.find((tier) => tier.items.length)?.items[0] ?? unranked[0];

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
              color: tierTextColor(color),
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

interface Props {
  list: SavedList;
  // Undo puts focus back on the row it restored.
  restored: boolean;
  onResume: (ranking: Ranking) => void;
  onDelete: (title: string) => void;
}

export default function SavedListRow({
  list,
  restored,
  onResume,
  onDelete,
}: Props) {
  const resumeSave = useResumeSave();
  const [open, setOpen] = useState(false);
  const previewId = useId();
  const { board, lookup, mediaId, kind } = list;
  const found = useQuery({
    queryKey: ["title-info", mediaId],
    queryFn:
      !list.title && lookup
        ? ({ signal }) => getTitleInfo(lookup.type, lookup.id, signal)
        : skipToken,
    staleTime: Infinity,
  });
  // Don't hold up Resume while a failed lookup retries.
  const naming = found.isLoading && !found.failureCount;
  const info: SaveInfo | undefined = list.title
    ? { title: list.title, imageUrl: list.imageUrl }
    : found.data;
  const title = info?.title ?? `Untitled ${kind} list`;
  // Collections have no cover of their own. Their top pick stands in.
  const cover = info?.imageUrl ?? (board && topPick(board))?.imageUrl;

  const resume = () => {
    const initial = resumeSave(mediaId);
    if (initial) onResume({ mediaId, title, info, anime: list.anime, initial });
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
