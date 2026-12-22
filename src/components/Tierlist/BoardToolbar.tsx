import { useContext, useState, type RefObject } from "react";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import Add from "@mui/icons-material/Add";
import Save from "@mui/icons-material/Save";
import SaveAlt from "@mui/icons-material/SaveAlt";
import Restore from "@mui/icons-material/Restore";
import Tune from "@mui/icons-material/Tune";
import AppContext from "../../contexts/AppContext";
import type { Board } from "./boardReducer";
import {
  getSaveStatus,
  loadBoard,
  saveBoard,
  type SaveInfo,
  storageErrorMessage,
  storageUnavailable,
} from "./storage";
import { exportBoard } from "./export";
import ExportDialog from "./ExportDialog";
import styles from "./Tierlist.module.css";

interface Props {
  entry: "fresh" | "resumed" | "prompt";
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

const BoardToolbar = ({
  entry,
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
  const { setMessage } = useContext(AppContext);
  // ListMaker keys the board by media ID, so switching titles resets the
  // Load button and confirmation dialog along with the board.
  const [saveStatus, setSaveStatus] = useState(() => getSaveStatus(mediaId));
  const [confirmLoadOpen, setConfirmLoadOpen] = useState(false);

  const [fresh, setFresh] = useState(entry === "fresh");
  const [exporting, setExporting] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [unopened, setUnopened] = useState(
    saveStatus === "saved" && entry !== "resumed"
  );
  const handleExport = async () => {
    if (!boardRef.current || exporting) return;
    setExporting(true);
    try {
      await exportBoard(boardRef.current, title, mediaId);
    } catch {
      setMessage?.({
        text: "Could not create the image. Try downloading again.",
        severity: "error",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleSave = () => {
    try {
      if (
        unopened &&
        !window.confirm("Replace your saved ranking in this browser?")
      )
        return;
      saveBoard(mediaId, board, info);
      setUnopened(false);
      onSaved(board);
      setSaveStatus("saved");
      setMessage?.({ 
        text: "Saved. Find it under Saved on the home page.",
        severity: "success",
      });
    } catch (error) {
      setMessage?.({ text: storageErrorMessage(error), severity: "error" });
    }
  };

  const handleLoad = () => {
    setConfirmLoadOpen(false);
    try {
      const saved = loadBoard(mediaId);
      if (!saved) {
        setUnopened(false);
        setSaveStatus("empty");
        return;
      }
      setUnopened(false);
      onLoad(saved);
      setMessage?.({ text: "Loaded saved tierlist!", severity: "success" });
    } catch (error) {
      setMessage?.({ text: storageErrorMessage(error), severity: "error" });
    }
  };

  return (
    <>
      {saveStatus === "unavailable" && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {storageUnavailable}
        </Alert>
      )}
      {unopened && !fresh && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
            mb: 1,
          }}
        >
          {dirty ? (
            <small>Unsaved changes</small>
          ) : (
            <small>Ranking saved in this browser</small>
          )}
          <Button
            variant="contained"
            onClick={() => (dirty ? setConfirmLoadOpen(true) : handleLoad())}
          >
            Resume
          </Button>
          <Button onClick={() => setFresh(true)}>
            {dirty ? "Keep editing" : "Start fresh"}
          </Button>
        </Box>
      )}
      <Box
        sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}
      >
        {dirty && (!unopened || fresh) && <small>Unsaved changes</small>}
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
            onClick={() => (dirty ? setConfirmLoadOpen(true) : handleLoad())}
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
      <Dialog
        open={confirmLoadOpen}
        onClose={() => setConfirmLoadOpen(false)}
        aria-labelledby="load-confirm-dialog-title"
        aria-describedby="load-confirm-dialog-description"
      >
        <DialogTitle id="load-confirm-dialog-title">
          Load saved tierlist?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="load-confirm-dialog-description">
            Loading your saved tierlist will replace your current tiers and
            rankings. Are you sure you want to continue?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button autoFocus onClick={() => setConfirmLoadOpen(false)}>
            No
          </Button>
          <Button onClick={handleLoad} variant="contained">
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BoardToolbar;
