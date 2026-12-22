import { lazy, Suspense, useState } from "react";
import "./App.css";
import ListMaker from "./pages/ListMaker";
import type { OpenBoard } from "./pages/boardHistory";
import ErrorBoundary, { CrashAlert } from "./components/ErrorBoundary";
import Header from "./components/Header";
import MessageContext from "./contexts/MessageContext";
import type { Ranking } from "./saves/storage";
import { readShareLink } from "./share/shareLink";
import { boardPath } from "./utils/paths";
import { Alert, CssBaseline, LinearProgress, Snackbar } from "@mui/material";
import type { SnackbarMessage } from "./utils/common";

const SharedRanking = lazy(() => import("./pages/SharedRanking"));

const App = () => {
  const [message, setMessage] = useState<SnackbarMessage>({
    text: "",
    severity: "success",
  });

  const [shareLink, setShareLink] = useState(() => readShareLink(location));
  const [start, setStart] = useState<OpenBoard>();

  // The board takes over the shared page's address, so Back returns to wherever
  // the link was opened.
  const startOwn = (ranking: Ranking) => {
    history.replaceState(history.state, "", boardPath(ranking.mediaId));
    setStart({ from: ranking.anime ? "collections" : "search", ranking });
    setShareLink(undefined);
  };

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
            {shareLink ? (
              <Suspense fallback={<LinearProgress />}>
                <SharedRanking link={shareLink} onStart={startOwn} />
              </Suspense>
            ) : (
              <ListMaker start={start} />
            )}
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
