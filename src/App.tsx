import { useState, ReactElement } from "react";
import "./App.css";
import ListMaker from "./pages/ListMaker";
import Header from "./components/Header";
import AppContext from "./contexts/AppContext";
import { Alert, CssBaseline, Snackbar } from "@mui/material";
import { SnackbarMessage } from "./utils/common";

const App = (): ReactElement => {
  const [message, setMessage] = useState<SnackbarMessage>({
    text: "",
    severity: "success",
  });

  const handleCloseMessage = (): void => {
    setMessage({ text: "", severity: message.severity });
  };

  return (
    <div id="app">
      <CssBaseline />
      <AppContext.Provider value={{ setMessage }}>
        <Header />
        <div id="appContent">
          <ListMaker />
        </div>
        <Snackbar
          key={message?.text}
          autoHideDuration={4500}
          onClose={handleCloseMessage}
          open={Boolean(message?.text)}
        >
          <Alert
            elevation={6}
            variant="filled"
            onClose={handleCloseMessage}
            severity={message?.severity}
          >
            {message?.text}
          </Alert>
        </Snackbar>
      </AppContext.Provider>
    </div>
  );
};

export default App;
