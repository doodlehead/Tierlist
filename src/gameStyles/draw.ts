import type { Scene } from "./useCanvas";

// Spreads things out the same way every time, without storing where they are.
export const scatter = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

// A soft round light. The color is written as channels, such as "255 0 0".
export function glow(
  { context }: Scene,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
) {
  const fill = context.createRadialGradient(x, y, 0, x, y, radius);
  fill.addColorStop(0, `rgb(${color} / ${alpha})`);
  fill.addColorStop(1, `rgb(${color} / 0)`);
  context.fillStyle = fill;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
