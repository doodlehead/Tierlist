export const DefaultColourOrder = [
  "red",
  "red-orange",
  "orange",
  "yellow",
  "yellow-green",
  "green",
  "cyan",
  "blue",
  "dark-blue",
  "pink",
  "purple",
  "black",
  "dark-grey",
  "grey",
  "white",
];

export const DefaultTiers = ["S", "A", "B", "C", "D", "E", "F"];

// Let swipes scroll the page. Hold briefly to drag a character on touchscreens.
export const characterDragOptions = {
  group: "tierlist",
  // Touch events still deliver touchend after scrolling cancels the pointer.
  supportPointer: false,
  delayOnTouchOnly: true,
  delay: 120,
  touchStartThreshold: 5,
};

export const tierColour = (index: number) =>
  `var(--tier-${DefaultColourOrder[index % DefaultColourOrder.length]})`;
