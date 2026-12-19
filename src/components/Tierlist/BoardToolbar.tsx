import { useContext, useState, type RefObject } from "react";
import {
  Alert,
  Box,
  Button,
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
import AppContext from "../../contexts/AppContext";
import { hasRankingsOrCustomTiers, type Board } from "./boardReducer";
import {
  getSaveStatus,
  loadBoard,
  saveBoard,
  storageErrorMessage,
  storageUnavailable,
} from "./storage";
import { exportBoard } from "./export";
import styles from "./Tierlist.module.css";

interface Props {
  mediaId: string;
  board: Board;
  boardRef: RefObject<HTMLDivElement | null>;
  onAdd: () => void;
  onLoad: (board: Board) => void;
}

const BoardToolbar = ({ mediaId, board, boardRef, onAdd, onLoad }: Props) => {
  const { setMessage } = useContext(AppContext);
  // ListMaker keys the board by media ID, so switching titles resets the
  // Load button and confirmation dialog along with the board.
  const [saveStatus, setSaveStatus] = useState(() => getSaveStatus(mediaId));
  const [confirmLoadOpen, setConfirmLoadOpen] = useState(false);

  const handleExport = async () => {
    if (!boardRef.current) return;
    try {
      await exportBoard(boardRef.current, mediaId);
    } catch (error) {
      console.error("Could not generate image", error);
    }
  };

  const handleSave = () => {
    try {
      saveBoard(mediaId, board);
      setSaveStatus("saved");
      setMessage?.({ text: "Saved successfully!", severity: "success" });
    } catch (error) {
      setMessage?.({ text: storageErrorMessage(error), severity: "error" });
    }
  };

  const handleLoad = () => {
    setConfirmLoadOpen(false);
    try {
      const saved = loadBoard(mediaId);
      if (!saved) {
        setSaveStatus("empty");
        return;
      }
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
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
        <Button
          onClick={handleExport}
          variant="outlined"
          startIcon={<SaveAlt />}
        >
          Download<span className={styles.downloadSuffix}>&nbsp;image</span>
        </Button>
        <Button onClick={handleSave} variant="outlined" startIcon={<Save />}>
          Save
        </Button>
        {saveStatus === "saved" && (
          <Button
            onClick={() =>
              hasRankingsOrCustomTiers(board)
                ? setConfirmLoadOpen(true)
                : handleLoad()
            }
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
          <Button onClick={() => setConfirmLoadOpen(false)}>No</Button>
          <Button onClick={handleLoad} variant="contained" autoFocus>
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BoardToolbar;
