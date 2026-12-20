import { Box, ListSubheader, Menu, MenuItem, Typography } from "@mui/material";
import Check from "@mui/icons-material/Check";
import { findCharacterTier, type BoardTier } from "./boardReducer";
import type { QuickAssignTarget } from "./CharacterTile";

interface Props {
  target: QuickAssignTarget;
  tiers: BoardTier[];
  onAssign: (id: number | null) => void;
  onClose: () => void;
}

const QuickAssignMenu = ({ target, tiers, onAssign, onClose }: Props) => {
  const { char, position } = target;
  const current = findCharacterTier(tiers, char.id)?.id ?? null;
  const options = [
    ...tiers,
    { id: null, name: "Unranked", color: "transparent" },
  ];

  return (
    <Menu
      open
      anchorReference="anchorPosition"
      anchorPosition={position}
      onClose={onClose}
      onContextMenu={(event) => {
        event.preventDefault();
        onClose();
      }}
      slotProps={{
        list: {
          "aria-label": `Quick assign ${char.name}`,
          sx: { p: 0.75 },
        },
        paper: {
          sx: {
            width: 220,
            maxHeight: "calc(100dvh - 32px)",
            bgcolor: "var(--dark-grey)",
            backgroundImage: "none",
            border: 1,
            borderColor: "divider",
          },
        },
      }}
    >
      <ListSubheader
        disableSticky
        sx={{
          bgcolor: "transparent",
          px: 1.25,
          py: 0.75,
          mb: 0.5,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Typography
          component="div"
          sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.3 }}
        >
          QUICK ASSIGN
        </Typography>
        <Typography
          title={char.name}
          color="text.primary"
          sx={{
            fontWeight: 600,
            whiteSpace: "normal",
            overflowWrap: "anywhere",
          }}
        >
          {char.name}
        </Typography>
      </ListSubheader>
      {options.map(({ id, name, color }) => (
        <MenuItem
          key={id ?? "unranked"}
          role="menuitemradio"
          aria-checked={current === id}
          onClick={() => (current === id ? onClose() : onAssign(id))}
          sx={{
            gap: 1.5,
            px: 1.25,
            minHeight: 38,
            borderRadius: 1,
            fontWeight: 600,
            "&:hover, &.Mui-focusVisible": { bgcolor: "action.selected" },
          }}
        >
          <Box
            component="span"
            sx={{
              width: 16,
              height: 16,
              flexShrink: 0,
              borderRadius: "4px",
              bgcolor: color,
              border:
                id === null
                  ? "1px dashed var(--hint)"
                  : "1px solid rgba(255,255,255,.2)",
            }}
          />
          <Box
            component="span"
            sx={{ flex: 1, whiteSpace: "normal", overflowWrap: "anywhere" }}
          >
            {name}
          </Box>
          {current === id && <Check fontSize="small" />}
        </MenuItem>
      ))}
    </Menu>
  );
};

export default QuickAssignMenu;
