import { useState } from "react";
import "./App.css";
import ListMaker from "./pages/ListMaker";
import ErrorBoundary, { CrashAlert } from "./components/ErrorBoundary";
import Header from "./components/Header";
import MessageContext from "./contexts/MessageContext";
import { Alert, CssBaseline, Snackbar } from "@mui/material";
import type { SnackbarMessage } from "./utils/common";

const App = () => {
  const [message, setMessage] = useState<SnackbarMessage>({
    text: "",
    severity: "success",
  });

  // Keep the severity so the alert doesn't change color while it closes.
  const handleCloseMessage = () =>
    setMessage({ text: "", severity: message.severity });

  return (
    <div id="app">
      <CssBaseline />
      <MessageContext.Provider value={setMessage}>
        <Header />
        <div id="appContent">
          <ErrorBoundary
            fallback={
              <main className="pageRoot crash">
                <CrashAlert>
                  Something went wrong. Reload the page to continue.
                </CrashAlert>
              </main>
            }
          >
            <ListMaker />
          </ErrorBoundary>
        </div>
        <Snackbar
          key={message.text}
          autoHideDuration={4500}
          onClose={handleCloseMessage}
          open={Boolean(message.text)}
        >
          <Alert
            elevation={6}
            variant="filled"
            onClose={handleCloseMessage}
            severity={message.severity}
          >
            {message.text}
          </Alert>
        </Snackbar>
      </MessageContext.Provider>
    </div>
  );
};

export default App;
