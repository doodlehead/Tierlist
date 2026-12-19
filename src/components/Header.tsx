import { AppBar, Container, Toolbar, Typography } from "@mui/material";

const Header = () => (
  <AppBar position="static">
    <Container maxWidth="xl">
      <Toolbar>
        <Typography
          variant="h1"
          sx={{
            pt: 1,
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
