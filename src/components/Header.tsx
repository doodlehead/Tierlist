import { useState } from "react";
import {
  Button,
  IconButton,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import HelpOutline from "@mui/icons-material/HelpOutlined";

const Header = () => {
  const { mode, systemMode, setMode } = useColorScheme();
  const dark = (mode === "system" ? systemMode : mode) === "dark";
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
      <IconButton
        aria-label="Dark mode"
        aria-pressed={dark}
        title={dark ? "Switch to light mode" : "Switch to dark mode"}
        onClick={() => setMode(dark ? "light" : "dark")}
      >
        {dark ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="guide"
      >
        <DialogTitle id="guide">How it works</DialogTitle>
        <DialogContent>
          <p>
            <strong>Pick a title.</strong> Search for a TV show, anime, manga or
            game, or choose a cover to load its characters.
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
