import { Box, ButtonBase, Typography } from "@mui/material";
import { getContrastRatio } from "@mui/material/styles";
import Check from "@mui/icons-material/Check";
import { tierPalette } from "./constants";

interface Props {
  color: string;
  onChange: (color: string) => void;
}

const TierColorPicker = ({ color, onChange }: Props) => (
  <Box role="group" aria-label="Tier color" sx={{ mt: 1.5 }}>
    <Typography variant="subtitle2" sx={{ mb: 1 }}>
      Tier color
    </Typography>
    <Box
      sx={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 1 }}
    >
      {tierPalette.map((preset) => {
        const selected = color.toLowerCase() === preset.color;
        return (
          <ButtonBase
            key={preset.color}
            type="button"
            aria-label={preset.name}
            title={preset.name}
            aria-pressed={selected}
            onClick={() => onChange(preset.color)}
            sx={{
              height: 42,
              bgcolor: preset.color,
              borderRadius: 1,
              border: "1px solid var(--line)",
              color:
                getContrastRatio(preset.color, "#111") >= 4.5
                  ? "#111"
                  : "white",
              "&:hover, &:focus-visible": {
                outline: "2px solid var(--ink)",
                outlineOffset: 2,
              },
            }}
          >
            {selected && <Check />}
          </ButtonBase>
        );
      })}
    </Box>
    <Box
      component="label"
      sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        p: 1.25,
        mt: 2,
        "&:hover": { bgcolor: "action.hover" },
        "&:focus-within": { outline: "2px solid var(--ink)" },
      }}
    >
      <Box
        sx={{
          width: 24,
          height: 24,
          bgcolor: color,
          borderRadius: 0.75,
          border: 1,
          borderColor: "divider",
        }}
      />
      <Typography variant="body2">Custom color</Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ ml: "auto", fontFamily: "monospace" }}
      >
        {color.toUpperCase()}
      </Typography>
      <input
        type="color"
        aria-label="Custom color"
        value={color}
        onChange={(event) => onChange(event.target.value)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: 0,
          cursor: "pointer",
        }}
      />
    </Box>
  </Box>
);

export default TierColorPicker;
