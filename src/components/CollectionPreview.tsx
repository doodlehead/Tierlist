import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  LinearProgress,
  TextField,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import type { CharacterDragItem } from "../utils/common";

interface Props {
  title: string;
  items: CharacterDragItem[];
  loading: boolean;
  onRetry?: () => void;
  action: string;
  onChoose: () => void;
  onClose: () => void;
}

export default function CollectionPreview({
  title,
  items,
  loading,
  onRetry,
  action,
  onChoose,
  onClose,
}: Props) {
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(query)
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
          <TextField
            type="search"
            size="small"
            label="Find a title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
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
          className="posterGrid"
          key={query}
          tabIndex={0}
          role="region"
          aria-label="Anime titles"
        >
          {matches.map((item) => (
            <figure key={item.id}>
              <img loading="lazy" src={item.imageUrl} alt="" />
              <figcaption>{item.name}</figcaption>
            </figure>
          ))}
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
