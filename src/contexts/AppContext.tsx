import { createContext } from "react";
import { SnackbarMessage } from "../utils/common";

type ContextProps = {
  setMessage: (msg: SnackbarMessage) => void;
};

const AppContext = createContext<Partial<ContextProps>>({});

export default AppContext;
