import { scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./zenlessZoneZero.css";

const signals = ["#d5e300", "#2f7dff", "#ff5a1f", "#c42bff", "#f2f2ee"];

function screw({ context }: Scene, x: number, y: number) {
  context.beginPath();
  context.arc(x, y, 2, 0, Math.PI * 2);
  context.fill();
}

// A wall of old televisions behind halftone dots. Now and then one picks up a
// signal.
function drawTelevisions(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = width < 700 ? 118 : 172;
  const tall = size * 0.8;
  const columns = Math.ceil(width / size) + 1;
  const rows = Math.ceil(height / tall) + 1;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const seed = row * 31 + column;
      const x = column * size - (row % 2) * size * 0.4 - 20;
      const y = row * tall - 20;
      const case_ = 0.6 + scatter(seed) * 0.4;
      context.fillStyle = dark
        ? `rgb(58 58 61 / ${case_})`
        : `rgb(190 191 186 / ${case_})`;
      context.beginPath();
      context.roundRect(x + 4, y + 4, size - 8, tall - 8, 12);
      context.fill();
      context.fillStyle = dark ? "#101012" : "#a4a59f";
      context.beginPath();
      context.roundRect(x + 13, y + 13, size - 50, tall - 26, 13);
      context.fill();

      const turn = (time / 7 + scatter(seed + 40)) % 1;
      const on = scatter(seed + Math.floor(time / 7 + scatter(seed + 40)));
      if (on > 0.8) {
        // The picture flickers on, holds, and drops to a line.
        const strength = Math.min(1, turn * 14, (1 - turn) * 9);
        const shown = Math.max(1, (tall - 26) * Math.min(1, strength * 1.4));
        context.save();
        context.clip();
        context.globalAlpha =
          strength * (dark ? 0.55 : 0.5) * (0.85 + 0.15 * Math.sin(time * 21));
        context.fillStyle = signals[Math.floor(on * 997) % signals.length];
        const middle = y + tall / 2;
        context.fillRect(x + 13, middle - shown / 2, size - 50, shown);
        context.fillStyle = dark ? "#0a0a0b" : "#7a7b75";
        for (let line = y + 14; line < y + tall - 12; line += 4) {
          context.fillRect(x + 13, line, size - 50, 1.4);
        }
        context.restore();
      }
      context.fillStyle = dark ? "#6a6a6e" : "#8d8e88";
      screw(scene, x + size - 21, y + 24);
      screw(scene, x + size - 21, y + 36);
      for (let slot = 0; slot < 4; slot++) {
        context.fillRect(x + size - 28, y + tall - 34 + slot * 5, 14, 2);
      }
    }
  }
  // Halftone, heaviest in the bottom corner.
  context.fillStyle = dark ? "rgb(0 0 0 / 0.5)" : "rgb(236 236 231 / 0.62)";
  context.fillRect(0, 0, width, height);
  context.fillStyle = dark ? "rgb(213 227 0 / 0.2)" : "rgb(20 20 20 / 0.17)";
  const step = 13;
  for (let y = height; y > height - 330; y -= step) {
    for (let x = width; x > width - 620; x -= step) {
      const reach = 1 - (width - x) / 620 - (height - y) / 330;
      if (reach <= 0) continue;
      context.beginPath();
      context.arc(x, y, reach * 6.5, 0, Math.PI * 2);
      context.fill();
    }
  }
}

const Backdrop = () => <canvas ref={useCanvas(drawTelevisions)} />;

// Every television switches on, then drops back to a line.
const Cover = () =>
  Array.from({ length: 15 }, (_, index) => (
    <i
      key={index}
      style={{
        color: signals[Math.floor(scatter(index + 5) * signals.length)],
        animationDelay: `${scatter(index) * 220}ms`,
        transitionDelay: `${scatter(index + 60) * 200}ms`,
      }}
    />
  ));

// The rank slams onto the card over a burst.
const Flourish = ({ rarity = "S" }: { rarity?: string }) => (
  <div className="zz-rank" data-rarity={rarity}>
    <svg viewBox="-100 -100 200 200">
      <polygon
        points={Array.from({ length: 26 }, (_, index) => {
          const reach = index % 2 ? 54 : 76 + scatter(index) * 24;
          const angle = (index / 26) * Math.PI * 2;
          return `${Math.cos(angle) * reach},${Math.sin(angle) * reach}`;
        }).join(" ")}
      />
    </svg>
    <b>{rarity}</b>
  </div>
);

const style: GameStyle = {
  key: "zzz",
  Backdrop,
  Cover,
  coverTimes: [560, 480],
  Flourish,
  flourishTime: 900,
  badges: ["attribute", "specialty"],
  rarity: "rank",
};
export default style;
