import { AppBar, Container, Toolbar, Typography } from "@mui/material";

const Header = () => (
  <AppBar position="static" sx={{ backgroundColor: "#1A1F2C" }}>
    <Container maxWidth="xl">
      <Toolbar>
        <Typography
          sx={{
            fontWeight: 600,
            fontSize: "32px",
            paddingTop: "8px",
            backgroundImage: "linear-gradient(to right, #FEFEFE, #D3D7DD)",
            color: "transparent",
            backgroundClip: "text",
          }}
        >
          RankMaster
        </Typography>
      </Toolbar>
    </Container>
  </AppBar>
);

export default Header;
