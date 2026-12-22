import { createContext } from "react";
import type { SnackbarMessage } from "../utils/common";

// Shows a message in the app's snackbar.
const MessageContext = createContext<(message: SnackbarMessage) => void>(
  () => {},
);

export default MessageContext;
