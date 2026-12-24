import { useContext, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import Share from "@mui/icons-material/Share";
import { describeBoard, track } from "../../analytics/analytics";
import MessageContext from "../../contexts/MessageContext";
import { shareUrl } from "../../share/shareLink";
import type { Board } from "./boardReducer";

interface Props {
  title: string;
  mediaId: string;
  board: Board;
}

// Chat apps can cut off or refuse longer links.
const safeLength = 2000;

export default function ShareButton({ title, mediaId, board }: Props) {
  const showMessage = useContext(MessageContext);
  // The link to copy by hand when the browser won't.
  const [manual, setManual] = useState<string>();

  const count = (method: "share menu" | "copied" | "copied by hand") =>
    track("link_shared", { ...describeBoard(mediaId, title), method });

  const share = async () => {
    const url = shareUrl(mediaId, title, board);
    const touch = matchMedia("(pointer: coarse)").matches;
    if (touch && "share" in navigator) {
      try {
        await navigator.share({ title: `${title} tier list`, url });
        count("share menu");
        return;
      } catch (error) {
        // Closing the share menu is not a failure.
        if (error instanceof DOMException && error.name === "AbortError")
          return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      setManual(url);
      count("copied by hand");
      return;
    }
    count("copied");
    if (url.length > safeLength)
      showMessage({
        text: "Link copied. It’s very long, so some apps may cut it off. An image is safer.",
        severity: "warning",
      });
    else
      showMessage({
        text: "Link copied. It shows this ranking as it is now.",
        severity: "success",
      });
  };

  return (
    <>
      <Button variant="outlined" startIcon={<Share />} onClick={share}>
        Share
      </Button>
      <Dialog
        open={!!manual}
        onClose={() => setManual(undefined)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="share-title"
      >
        <DialogTitle id="share-title">Copy this link</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Link to this ranking"
            value={manual ?? ""}
            onFocus={(event) => event.target.select()}
            slotProps={{ input: { readOnly: true } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setManual(undefined)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
