import { getContrastRatio } from "@mui/material/styles";

export const tierPalette = [
  { name: "Red", color: "#ff7f7f" },
  { name: "Red orange", color: "#ffbf7f" },
  { name: "Orange", color: "#ffdf7e" },
  { name: "Yellow", color: "#fdff7f" },
  { name: "Yellow green", color: "#bfff7e" },
  { name: "Green", color: "#7eff7e" },
  { name: "Cyan", color: "#7effff" },
  { name: "Blue", color: "#7fbfff" },
  { name: "Dark blue", color: "#7f7fff" },
  { name: "Pink", color: "#ff7fff" },
  { name: "Purple", color: "#bf7fbf" },
  { name: "Black", color: "#3b3b3b" },
  { name: "Dark grey", color: "#858585" },
  { name: "Grey", color: "#cfcfcf" },
  { name: "White", color: "#f7f7f7" },
];

export const defaultTiers = ["S", "A", "B", "C", "D", "E", "F"];

// Let swipes scroll the page. Hold briefly to drag a character on touchscreens.
export const characterDragOptions = {
  group: "tierlist",
  // Touch events still deliver touchend after scrolling cancels the pointer.
  supportPointer: false,
  delayOnTouchOnly: true,
  delay: 120,
  touchStartThreshold: 5,
};

export const defaultTierColor = (index: number) =>
  tierPalette[index % tierPalette.length].color;

// Labels use dark ink unless the tier color is too dark to read it on.
export const tierTextColor = (background: string) =>
  getContrastRatio(background, "#121926") < 4.5 ? "white" : "#121926";
