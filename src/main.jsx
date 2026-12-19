import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from "react-router";
import "./index.css";
import App from "./App.tsx";
import { ThemeProvider, createTheme } from "@mui/material/styles";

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

const darkTheme = createTheme({
  shape: {
    borderRadius: "8px"
  },
  palette: {
    mode: 'dark',
    primary: {
      main: '#2980B9',
    },
    secondary: {
      main: '#f50057',
    },
    background: {
      default: '#1d2532',
      paper: '#1E2E41',
    },
    text: {
      hint: '#D1D5DB',
    },
  },
  typography: {
    fontFamily: 'Roboto',
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={darkTheme}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<App />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>
);

// Retire service workers installed by earlier versions of the app.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready
    .then(registration => registration.unregister())
    .catch(error => console.error(error.message));
}
