import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import HelpOutline from "@mui/icons-material/HelpOutlined";

const Header = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="masthead">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path
          d="M4 5H20M4 12H15M4 19H9"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
      Tierlist Maker
      <Button endIcon={<HelpOutline />} onClick={() => setOpen(true)}>
        How it works
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="guide"
      >
        <DialogTitle id="guide">How it works</DialogTitle>
        <DialogContent>
          <p>
            <strong>Pick a title.</strong> Search for a TV show, anime or manga,
            or choose a cover to load its characters.
          </p>
          <p>
            <strong>Rank the cast.</strong> Drag a portrait into a tier, or
            click, tap or press Enter on it to choose a rank. On touchscreens,
            hold briefly to drag.
          </p>
          <p>
            <strong>Edit tiers.</strong> Select a label to rename it. Drag the
            label or use the up and down arrow keys to reorder. Open tier
            settings for colors and more.
          </p>
          <p>
            <strong>Save and share.</strong> Save keeps one ranking per title in
            this browser. Return to the title and choose Load to resume.
            Download image creates a PNG to share.
          </p>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </header>
  );
};
export default Header;
