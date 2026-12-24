import {
  useContext,
  useEffect,
  useImperativeHandle,
  useState,
  type Ref,
  type RefObject,
} from "react";
import { Alert, Button, ButtonGroup } from "@mui/material";
import Add from "@mui/icons-material/Add";
import Check from "@mui/icons-material/Check";
import Save from "@mui/icons-material/Save";
import SaveAlt from "@mui/icons-material/SaveAlt";
import Tune from "@mui/icons-material/Tune";
import { describeBoard, track, trackError } from "../../analytics/analytics";
import MessageContext from "../../contexts/MessageContext";
import { progress, timeAgo } from "../../saves/describe";
import { type SaveInfo, storageUnavailable } from "../../saves/storage";
import type { Board } from "./boardReducer";
import ConfirmDialog from "./ConfirmDialog";
import { countFilteredOut, exportBoard } from "./export";
import ExportDialog from "./ExportDialog";
import ShareButton from "./ShareButton";
import { useBoardSave } from "./useBoardSave";
import styles from "./Tierlist.module.css";

export interface BoardControls {
  // Opens this title's save, if the board isn't already showing it.
  resume: () => void;
}

interface Props {
  controls: Ref<BoardControls>;
  entry: "fresh" | "resumed" | "prompt";
  draftRestored: boolean;
  dirty: boolean;
  title: string;
  mediaId: string;
  info?: SaveInfo;
  board: Board;
  boardRef: RefObject<HTMLDivElement | null>;
  onAdd: () => void;
  onSynced: (board: Board) => void;
  onDiscard: () => void;
  // The button that was pressed is gone, so focus needs somewhere to go.
  onSettled: () => void;
  askToLeave: boolean;
  onLeave: () => void;
  onStay: () => void;
  saved: boolean;
  // Save was pressed for a title that had no save yet.
  onFirstSave: (button: HTMLElement) => void;
}

const BoardToolbar = ({
  controls,
  entry,
  draftRestored,
  dirty,
  title,
  mediaId,
  info,
  board,
  boardRef,
  onAdd,
  onSynced,
  onDiscard,
  onSettled,
  askToLeave,
  onLeave,
  onStay,
  saved,
  onFirstSave,
}: Props) => {
  const showMessage = useContext(MessageContext);
  const saving = useBoardSave({
    entry,
    draftRestored,
    mediaId,
    saved,
    info,
    board,
    onSynced,
    onDiscard,
  });
  const { save, unopened, restored, offered } = saving;
  const write = () => {
    const written = saving.write();
    if (written)
      track("ranking_saved", {
        ...describeBoard(mediaId, title),
        replaced: saved,
      });
    return written;
  };
  const opened = saving.opened && saved;
  const [asking, setAsking] = useState<"replace" | "resume" | "discard">();
  // Counts presses, so saving again redraws the check.
  const [confirmed, setConfirmed] = useState(0);
  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => setConfirmed(0), 1600);
    return () => clearTimeout(timer);
  }, [confirmed]);
  const [exporting, setExporting] = useState(false);
  const [options, setOptions] = useState<{ filteredOut: number }>();

  const handleExport = async () => {
    if (!boardRef.current || exporting) return;
    setExporting(true);
    try {
      await exportBoard(boardRef.current, title, mediaId);
    } catch (error) {
      trackError(error, "download");
      showMessage({
        text: "Could not create the image. Try downloading again.",
        severity: "error",
      });
    } finally {
      setExporting(false);
    }
  };

  const resume = () => {
    setAsking(undefined);
    saving.resume();
    onSettled();
  };
  const askToResume = () => (dirty ? setAsking("resume") : resume());
  useImperativeHandle(controls, () => ({
    resume: () => {
      if (unopened) askToResume();
    },
  }));

  const age =
    save.status === "saved" && save.savedAt ? timeAgo(save.savedAt) : undefined;
  const savedRanking = age
    ? `the ranking you saved ${age}`
    : "your saved ranking";
  const canSave = save.status !== "unavailable";

  let status = "";
  if (dirty)
    status = restored ? "Restored your unsaved changes" : "Unsaved changes";
  else if (opened) status = age ? `Saved ${age}` : "Saved in this browser";
  else if (saving.opened) status = "Deleted from saved lists";

  return (
    <>
      <div data-ui="toolbar" className={styles.toolbar} data-tier-control="">
        <div className={styles.actions}>
          <ButtonGroup
            variant="contained"
            disableElevation
            disabled={exporting}
          >
            <Button onClick={handleExport} startIcon={<SaveAlt />}>
              {exporting ? "Creating" : "Download"}
              <span className={styles.downloadSuffix}>&nbsp;image</span>
            </Button>
            <Button
              aria-label="Download options"
              aria-haspopup="dialog"
              title="Download options"
              onClick={() =>
                setOptions({ filteredOut: countFilteredOut(boardRef.current) })
              }
            >
              <Tune fontSize="small" />
            </Button>
          </ButtonGroup>
          <ShareButton title={title} mediaId={mediaId} board={board} />
          <Button
            onClick={(event) => {
              if (unopened) return setAsking("replace");
              if (!write()) return;
              setConfirmed(confirmed + 1);
              if (!saved) onFirstSave(event.currentTarget);
            }}
            variant="outlined"
            className={confirmed && !dirty ? styles.saveDone : undefined}
            startIcon={
              confirmed && !dirty ? (
                <Check key={confirmed} className={styles.confirmed} />
              ) : (
                <Save />
              )
            }
          >
            Save
          </Button>
          <Button variant="outlined" startIcon={<Add />} onClick={onAdd}>
            Add tier
          </Button>
        </div>
        {/* Always takes up a line, so the board never moves mid-ranking. */}
        <div className={styles.saveStatus}>
          <small role="status">{status}</small>
          {dirty && (opened || restored) && (
            <Button onClick={() => setAsking("discard")}>Discard</Button>
          )}
        </div>
      </div>
      {!canSave && (
        <Alert
          severity="warning"
          className={styles.fullRow}
          data-tier-control=""
        >
          {storageUnavailable}
        </Alert>
      )}
      {unopened && save.status === "unreadable" && (
        <Alert
          severity="warning"
          className={styles.fullRow}
          data-tier-control=""
        >
          {save.message}
        </Alert>
      )}
      {offered && save.status === "saved" && (
        <div data-ui="notice" className={styles.saveOffer} data-tier-control="">
          <p>
            <strong>You have a saved ranking</strong>
            <span>
              {age && `Saved ${age} · `}
              {progress(save.board)}
            </span>
          </p>
          <Button variant="contained" onClick={askToResume}>
            Resume
          </Button>
          <Button
            onClick={() => {
              saving.decline();
              onSettled();
            }}
          >
            {dirty ? "Keep editing" : "Start fresh"}
          </Button>
        </div>
      )}
      {options && (
        <ExportDialog
          title={title}
          mediaId={mediaId}
          board={board}
          boardRef={boardRef}
          filteredOut={options.filteredOut}
          onClose={() => setOptions(undefined)}
        />
      )}
      <ConfirmDialog
        open={asking === "replace"}
        title="Replace your saved ranking?"
        action="Replace"
        onConfirm={() => {
          setAsking(undefined);
          if (write()) setConfirmed(confirmed + 1);
        }}
        onClose={() => setAsking(undefined)}
      >
        Each title keeps one save. Saving this board replaces {savedRanking}.
      </ConfirmDialog>
      <ConfirmDialog
        open={asking === "resume"}
        title="Resume your saved ranking?"
        action="Resume"
        onConfirm={resume}
        onClose={() => setAsking(undefined)}
      >
        The changes you’ve made on this board will be lost.
      </ConfirmDialog>
      <ConfirmDialog
        open={asking === "discard"}
        title="Discard unsaved changes?"
        action="Discard"
        onConfirm={() => {
          setAsking(undefined);
          saving.discard();
          onSettled();
        }}
        onClose={() => setAsking(undefined)}
      >
        {opened
          ? `The board will go back to ${savedRanking}.`
          : "The board will go back to how it started."}
      </ConfirmDialog>
      <ConfirmDialog
        open={askToLeave}
        title={canSave ? "Save before you leave?" : "Leave without saving?"}
        action={canSave ? "Save" : "Discard"}
        onConfirm={() => {
          if (!canSave || write()) onLeave();
          else onStay();
        }}
        other={canSave ? { action: "Discard", onClick: onLeave } : undefined}
        onClose={onStay}
      >
        {title} has unsaved changes.
        {canSave && unopened && ` Saving replaces ${savedRanking}.`}
      </ConfirmDialog>
    </>
  );
};

export default BoardToolbar;
