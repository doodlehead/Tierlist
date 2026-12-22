import { useId, type ReactNode } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  action: string;
  onConfirm: () => void;
  // A second way forward, next to the main one.
  other?: { action: string; onClick: () => void };
  onClose: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  children,
  action,
  onConfirm,
  other,
  onClose,
}: Props) {
  const id = useId();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
    >
      <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id={`${id}-text`}>{children}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button autoFocus onClick={onClose}>
          Cancel
        </Button>
        {other && <Button onClick={other.onClick}>{other.action}</Button>}
        <Button onClick={onConfirm} variant="contained">
          {action}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
