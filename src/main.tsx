import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import "./index.css";
import { startAnalytics } from "./analytics/analytics";
import App from "./App";
import { ThemeProvider } from "@mui/material/styles";
import { theme } from "./theme";
import { gameStyleOnItsWay } from "./gameStyles/gameStyle";
import { readShareLink } from "./share/shareLink";
import { SearchType } from "./utils/common";
import { parseTitlePath } from "./utils/paths";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

// A gacha board's address waits for that game's look, so a reload never shows
// the app's own first. Shared rankings don't take on a look.
const address = readShareLink(location)
  ? undefined
  : parseTitlePath(location.pathname);
const styleOnItsWay =
  address?.type === SearchType.Gacha && gameStyleOnItsWay(address.id);

const render = () =>
  createRoot(root).render(
    <StrictMode>
      <ThemeProvider
        theme={theme}
        defaultMode="system"
        modeStorageKey="tierlist-mode"
        noSsr
        disableTransitionOnChange
      >
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </ThemeProvider>
    </StrictMode>,
  );
if (styleOnItsWay) void styleOnItsWay.then(render);
else render();

// index.html starts a reload from this color.
window.addEventListener("pagehide", () => {
  try {
    const { backgroundColor } = getComputedStyle(document.body);
    sessionStorage.setItem("tierlist-ground", backgroundColor);
  } catch {
    // The reload starts out white.
  }
});

startAnalytics();

// Retire service workers installed by earlier versions of the app.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.ready
    .then((registration) => registration.unregister())
    .catch((error) => console.error(error.message));
}
