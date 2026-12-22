import { useContext, useState, type RefObject } from "react";
import { Alert, Box, Button, ButtonGroup } from "@mui/material";
import Add from "@mui/icons-material/Add";
import Save from "@mui/icons-material/Save";
import SaveAlt from "@mui/icons-material/SaveAlt";
import Restore from "@mui/icons-material/Restore";
import Tune from "@mui/icons-material/Tune";
import MessageContext from "../../contexts/MessageContext";
import type { Board } from "./boardReducer";
import {
  getSaveStatus,
  loadBoard,
  saveBoard,
  type SaveInfo,
  storageErrorMessage,
  storageUnavailable,
} from "../../saves/storage";
import ConfirmLoadDialog from "./ConfirmLoadDialog";
import { exportBoard } from "./export";
import ExportDialog from "./ExportDialog";
import styles from "./Tierlist.module.css";

interface Props {
  entry: "fresh" | "resumed" | "prompt";
  // The board opened with unsaved work from an earlier visit.
  draftRestored: boolean;
  onDiscard: () => void;
  dirty: boolean;
  onSaved: (board: Board) => void;
  title: string;
  mediaId: string;
  info?: SaveInfo;
  board: Board;
  boardRef: RefObject<HTMLDivElement | null>;
  onAdd: () => void;
  onLoad: (board: Board) => void;
}

const noticeStyle = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 1,
  mb: 1,
};

const BoardToolbar = ({
  entry,
  draftRestored,
  onDiscard,
  dirty,
  onSaved,
  title,
  mediaId,
  info,
  board,
  boardRef,
  onAdd,
  onLoad,
}: Props) => {
  const showMessage = useContext(MessageContext);
  // ListMaker keys the board by media ID, so switching titles resets the
  // Load button and confirmation dialog along with the board.
  const [saveStatus, setSaveStatus] = useState(() => getSaveStatus(mediaId));
  const [confirmLoadOpen, setConfirmLoadOpen] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  // An unopened save is one this board would replace without showing it first.
  const [unopened, setUnopened] = useState(
    saveStatus === "saved" && entry !== "resumed",
  );
  const [promptDismissed, setPromptDismissed] = useState(entry === "fresh");
  const [restored, setRestored] = useState(draftRestored);
  const promptToResume = unopened && !promptDismissed && !restored;

  const handleExport = async () => {
    if (!boardRef.current || exporting) return;
    setExporting(true);
    try {
      await exportBoard(boardRef.current, title, mediaId);
    } catch {
      showMessage({
        text: "Could not create the image. Try downloading again.",
        severity: "error",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleSave = () => {
    if (
      unopened &&
      !window.confirm("Replace your saved ranking in this browser?")
    )
      return;
    try {
      saveBoard(mediaId, board, info);
      setUnopened(false);
      setRestored(false);
      onSaved(board);
      setSaveStatus("saved");
      showMessage({
        text: "Saved. Find it under Saved on the home page.",
        severity: "success",
      });
    } catch (error) {
      showMessage({ text: storageErrorMessage(error), severity: "error" });
    }
  };

  const handleLoad = () => {
    setConfirmLoadOpen(false);
    try {
      const saved = loadBoard(mediaId);
      setUnopened(false);
      if (!saved) {
        setSaveStatus("empty");
        return;
      }
      setRestored(false);
      onLoad(saved);
      showMessage({ text: "Loaded saved tierlist!", severity: "success" });
    } catch (error) {
      showMessage({ text: storageErrorMessage(error), severity: "error" });
    }
  };

  const requestLoad = () => {
    if (dirty) setConfirmLoadOpen(true);
    else handleLoad();
  };

  return (
    <>
      {saveStatus === "unavailable" && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {storageUnavailable}
        </Alert>
      )}
      {restored && (
        <Box sx={noticeStyle}>
          <small>Restored your unsaved changes</small>
          <Button
            onClick={() => {
              if (!window.confirm("Discard your unsaved changes?")) return;
              setRestored(false);
              onDiscard();
            }}
          >
            Discard
          </Button>
        </Box>
      )}
      {promptToResume && (
        <Box sx={noticeStyle}>
          <small>
            {dirty ? "Unsaved changes" : "Ranking saved in this browser"}
          </small>
          <Button variant="contained" onClick={requestLoad}>
            Resume
          </Button>
          <Button onClick={() => setPromptDismissed(true)}>
            {dirty ? "Keep editing" : "Start fresh"}
          </Button>
        </Box>
      )}
      <Box
        sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}
      >
        {dirty && !promptToResume && !restored && (
          <small>Unsaved changes</small>
        )}
        <ButtonGroup variant="contained" disableElevation disabled={exporting}>
          <Button onClick={handleExport} startIcon={<SaveAlt />}>
            {exporting ? "Creating" : "Download"}
            <span className={styles.downloadSuffix}>&nbsp;image</span>
          </Button>
          <Button
            aria-label="Download options"
            aria-haspopup="dialog"
            title="Download options"
            onClick={() => setOptionsOpen(true)}
          >
            <Tune fontSize="small" />
          </Button>
        </ButtonGroup>
        <Button onClick={handleSave} variant="outlined" startIcon={<Save />}>
          Save
        </Button>
        {saveStatus === "saved" && (
          <Button
            onClick={requestLoad}
            variant="outlined"
            startIcon={<Restore />}
          >
            Load
          </Button>
        )}
        <Button variant="outlined" startIcon={<Add />} onClick={onAdd}>
          Add tier
        </Button>
      </Box>
      {optionsOpen && (
        <ExportDialog
          title={title}
          mediaId={mediaId}
          board={board}
          boardRef={boardRef}
          onClose={() => setOptionsOpen(false)}
        />
      )}
      <ConfirmLoadDialog
        open={confirmLoadOpen}
        onConfirm={handleLoad}
        onClose={() => setConfirmLoadOpen(false)}
      />
    </>
  );
};

export default BoardToolbar;
