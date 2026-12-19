import { createTheme } from "@mui/material/styles";

export const darkTheme = createTheme({
  shape: {
    borderRadius: 8,
  },
  palette: {
    mode: "dark",
    primary: {
      main: "#2980B9",
    },
    secondary: {
      main: "#f50057",
    },
    background: {
      default: "#1d2532",
      paper: "#1E2E41",
    },
  },
  typography: {
    fontFamily: '"Roboto", sans-serif',
    h1: {
      fontSize: 32,
      lineHeight: 1.5,
      fontWeight: 600,
      letterSpacing: "normal",
    },
  },
  components: {
    MuiAppBar: {
      styleOverrides: { root: { backgroundColor: "#1A1F2C" } },
    },
  },
});
