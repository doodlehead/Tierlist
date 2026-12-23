import { useContext, useState } from "react";
import { Button, Drawer, IconButton } from "@mui/material";
import Close from "@mui/icons-material/Close";
import MessageContext from "../../contexts/MessageContext";
import SavedListRow from "./SavedListRow";
import {
  deleteSavedList,
  restoreSavedList,
  type SavedList,
} from "../../saves/savedLists";
import { storageErrorMessage, type Ranking } from "../../saves/storage";
import styles from "./SavedLists.module.css";

interface PanelProps {
  saves: SavedList[];
  // Open over the first screen, where closing it leaves titles to pick from.
  onPicker: boolean;
  onResume: (ranking: Ranking) => void;
  onChange: () => void;
  onClose: () => void;
}

function SavedPanel({
  saves,
  onPicker,
  onResume,
  onChange,
  onClose,
}: PanelProps) {
  const showMessage = useContext(MessageContext);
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
      showMessage({ text: storageErrorMessage(error), severity: "error" });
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
              <SavedListRow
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
          {onPicker && (
            <Button variant="outlined" onClick={onClose}>
              Pick a title
            </Button>
          )}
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
