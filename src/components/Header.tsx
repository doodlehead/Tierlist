import { useState, type Ref } from "react";
import {
  Button,
  IconButton,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
} from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import HelpOutline from "@mui/icons-material/HelpOutlined";

interface Props {
  // Where the current page puts its own buttons.
  actionsRef: Ref<HTMLDivElement>;
}

const Header = ({ actionsRef }: Props) => {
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
      <Button
        className="helpButton"
        endIcon={<HelpOutline />}
        onClick={() => setOpen(true)}
      >
        <span>How it works</span>
      </Button>
      <div ref={actionsRef} className="mastheadActions" />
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
            game to rank its characters. Or choose Anime titles to rank a
            collection of shows and movies, or Anything to get a list for any
            category you type.
          </p>
          <p>
            <strong>Rank your picks.</strong> Drag a portrait or cover into a
            tier, or click, tap or press Enter on it to choose a rank. On
            touchscreens, hold briefly to drag.
          </p>
          <p>
            <strong>Edit your items.</strong> On an Anything list, use Add item
            for whatever is missing. Select a tile to rename it, or to remove it
            or its picture.
          </p>
          <p>
            <strong>Edit tiers.</strong> Select a label to rename it. Drag the
            label or use the up and down arrow keys to reorder. Open tier
            settings for colors and more.
          </p>
          <p>
            <strong>Save and share.</strong> Save keeps one ranking per title,
            collection size or category in this browser. Resume or delete them
            from Saved lists, at the top of every page. Share makes a link that
            shows your ranking as it is now. Download image creates a JPEG, and
            the options button beside it changes the file type, quality and
            size.
          </p>
          <p>
            <strong>Your privacy.</strong> This site counts visits, the titles
            people open and the features they use, along with their kind of
            device and rough location. It also notes errors and how fast pages
            load.{" "}
            <Link href="https://posthog.com/privacy" color="inherit">
              PostHog
            </Link>{" "}
            does this without cookies, and never gets your rankings or anything
            you type.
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
