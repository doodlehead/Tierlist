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
  onConfirm: () => void;
  onClose: () => void;
}

const ConfirmLoadDialog = ({ open, onConfirm, onClose }: Props) => (
  <Dialog
    open={open}
    onClose={onClose}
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
      <Button autoFocus onClick={onClose}>
        No
      </Button>
      <Button onClick={onConfirm} variant="contained">
        Yes
      </Button>
    </DialogActions>
  </Dialog>
);

export default ConfirmLoadDialog;
