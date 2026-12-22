import type { Ref } from "react";
import { Alert, Button, LinearProgress } from "@mui/material";
import ArrowForward from "@mui/icons-material/ArrowForward";
import type { Size } from "../../utils/animeBoards";
import type { RankingSelection } from "./rankingSelection";
import { clearDraft, loadDraft } from "../../saves/drafts";
import { getSaveStatus, type Ranking } from "../../saves/storage";
import { useResumeSave } from "../../saves/useResumeSave";

interface Props {
  selection: RankingSelection;
  footerRef: Ref<HTMLDivElement>;
  onChangeSize: (size: Size) => void;
  onStart: (ranking: Ranking, button: HTMLButtonElement) => void;
}

export default function RankingOptions({
  selection,
  footerRef,
  onChangeSize,
  onStart,
}: Props) {
  const { label, board, size, sizes, items, query, showProgress } = selection;
  const resumeSave = useResumeSave();
  const saved = getSaveStatus(board.mediaId) === "saved";
  // The board brings its own unsaved work back when it opens.
  const resumable = saved || (!!items?.length && !!loadDraft(board.mediaId));

  const start = (
    { mediaId, title }: typeof board,
    initial: Ranking["initial"],
    button: HTMLButtonElement,
  ) =>
    onStart({ mediaId, title, info: { title }, anime: true, initial }, button);

  const resume = (target: typeof board, button: HTMLButtonElement) => {
    const snapshot = resumeSave(target.mediaId);
    if (snapshot) start(target, snapshot, button);
  };

  return (
    <>
      {showProgress && query.isFetching && !items && (
        <LinearProgress aria-label="Loading anime" />
      )}
      {!query.isFetching && !items?.length && (
        <Alert
          severity={query.isError ? "error" : "info"}
          action={<Button onClick={() => query.refetch()}>Retry</Button>}
        >
          {query.isError
            ? "Could not load this anime collection."
            : "No titles available in this collection."}
        </Alert>
      )}
      <div className="rankingFooter" ref={footerRef}>
        <label className="collectionSize">
          <span>{label}</span>
          <select
            aria-label="Number of titles"
            value={size}
            onChange={({ target: { value } }) =>
              onChangeSize(value === "All" ? value : Number(value))
            }
          >
            {sizes.map(({ value, disabled }) => (
              <option key={value} value={value} disabled={disabled}>
                {value === "All" ? "All titles" : `Top ${value}`}
              </option>
            ))}
          </select>
        </label>
        <div className="collectionActions">
          {resumable && (
            <Button
              variant="contained"
              onClick={(event) => {
                if (saved) resume(board, event.currentTarget);
                else if (items) start(board, items, event.currentTarget);
              }}
            >
              Resume
            </Button>
          )}
          <Button
            variant={resumable ? "outlined" : "contained"}
            endIcon={!resumable && <ArrowForward />}
            disabled={!items?.length}
            onClick={(event) => {
              if (!items?.length) return;
              clearDraft(board.mediaId);
              start(board, items, event.currentTarget);
            }}
          >
            {resumable ? "Start fresh" : "Start ranking"}
          </Button>
        </div>
      </div>
      {selection.unavailableSaves.map((save) => (
        <Button
          key={save.size}
          onClick={(event) => resume(save.board, event.currentTarget)}
        >
          Resume saved Top {save.size}
        </Button>
      ))}
    </>
  );
}
