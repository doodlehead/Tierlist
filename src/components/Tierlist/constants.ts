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

export const tierColour = (index: number) =>
  `var(--tier-${DefaultColourOrder[index % DefaultColourOrder.length]})`;
