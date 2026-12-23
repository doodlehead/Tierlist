import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Collapse, IconButton, Skeleton } from "@mui/material";
import DeleteOutline from "@mui/icons-material/DeleteOutlineOutlined";
import FormatListBulleted from "@mui/icons-material/FormatListBulleted";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { titleInfoQuery } from "../../utils/castQuery";
import type { Board } from "../Tierlist/boardReducer";
import { tierTextColor } from "../Tierlist/constants";
import { progress, timeAgo } from "../../saves/describe";
import type { SavedList } from "../../saves/savedLists";
import type { Ranking, SaveInfo } from "../../saves/storage";
import { useResumeSave } from "../../saves/useResumeSave";
import styles from "./SavedLists.module.css";

const topPick = ({ tiers, unranked }: Board) =>
  [...tiers.flatMap(({ items }) => items), ...unranked].find(
    ({ imageUrl }) => imageUrl,
  );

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
            {items.map((item) =>
              item.imageUrl ? (
                <img
                  key={item.id}
                  src={item.imageUrl}
                  alt={item.name}
                  title={item.name}
                  loading="lazy"
                />
              ) : (
                <span key={item.id} title={item.name}>
                  {item.name}
                </span>
              ),
            )}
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
  const { board, mediaId, kind } = list;
  const found = useQuery(titleInfoQuery(list.title ? undefined : list.lookup));
  // Don't hold up Resume while a failed lookup retries.
  const naming = found.isLoading && !found.failureCount;
  const info: SaveInfo | undefined = list.title
    ? { title: list.title, imageUrl: list.imageUrl }
    : found.data;
  const title = info?.title ?? `Untitled ${kind} list`;
  // Collections and custom lists have no cover of their own. Their top pick stands in.
  const cover = info?.imageUrl ?? (board && topPick(board))?.imageUrl;

  const resume = () => {
    const initial = resumeSave(mediaId);
    if (initial) onResume({ mediaId, title, info, anime: list.anime, initial });
  };

  return (
    <li>
      <div className={styles.row}>
        <span className={styles.cover}>
          {!cover && <FormatListBulleted />}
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
