import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  shape: { borderRadius: 10 },
  cssVariables: { colorSchemeSelector: "class" },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#103d3c" },
        secondary: { main: "#007864" },
        background: { default: "#f6f6ec", paper: "#fffefa" },
        text: { primary: "#103d3c", secondary: "#49645e" },
        divider: "#bfccc0",
      },
    },
    dark: {
      palette: {
        primary: { main: "#60e4c9", contrastText: "#103d3c" },
        secondary: { main: "#86dfce" },
        background: { default: "#101c1d", paper: "#1b2c2d" },
        text: { primary: "#f2f6ec", secondary: "#b6cbc5" },
        divider: "#425958",
      },
    },
  },
  typography: {
    fontFamily: '"DM Sans", sans-serif',
    button: { textTransform: "none", fontWeight: 750 },
    h6: { fontWeight: 800 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 42 } },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 16 } } },
  },
});
