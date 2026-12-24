import { glow, scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./nikke.css";

// The Outpost. A lit floor and drafting lines by day, and by night a lift shaft
// that keeps rising past steel plates.
function drawOutpost(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = Math.max(width, height);
  const ink = dark ? "255 255 255" : "60 66 80";
  // Everything bright stays clear of the board and its title.
  const margin = width / 2 - 575;
  if (dark) {
    const tall = 260;
    const rise = (time * 26) % tall;
    for (let y = -tall + rise; y < height + tall; y += tall) {
      const row =
        Math.round((y - rise) / tall) - Math.floor((time * 26) / tall);
      for (const side of [0, 1]) {
        const span = Math.max(34, margin) - scatter(row + side) * margin * 0.3;
        const x = side ? width - span : 0;
        context.fillStyle = `rgb(58 61 68 / ${0.45 + scatter(row * 3 + side) * 0.3})`;
        context.beginPath();
        const cut = 26;
        const inner = side ? x : x + span;
        const outer = side ? width : 0;
        const turn = side ? cut : -cut;
        context.moveTo(outer, y + 5);
        context.lineTo(inner + turn, y + 5);
        context.lineTo(inner, y + 5 + cut);
        context.lineTo(inner, y + tall - 5 - cut);
        context.lineTo(inner + turn, y + tall - 5);
        context.lineTo(outer, y + tall - 5);
        context.fill();
        context.fillStyle = "rgb(242 203 5 / 0.5)";
        for (let mark = 0; mark < 4 && margin > 60; mark++) {
          context.fillRect(inner + (side ? 16 : -20), y + 60 + mark * 13, 4, 7);
        }
      }
    }
    glow(scene, width / 2, height * 1.1, size * 0.5, "255 122 0", 0.2);
    glow(scene, width / 2, -80, size * 0.45, "24 170 250", 0.2);
  } else {
    const step = 58;
    context.strokeStyle = "rgb(60 66 80 / 0.06)";
    context.lineWidth = 1;
    context.beginPath();
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        context.roundRect(x + 2.5, y + 2.5, step - 5, step - 5, 5);
      }
    }
    context.stroke();
    // The floor behind a squad, running to a far wall.
    const wall = height * 0.72;
    const floor = context.createLinearGradient(0, wall, 0, height);
    floor.addColorStop(0, "rgb(243 243 244 / 1)");
    floor.addColorStop(1, "rgb(222 226 233 / 1)");
    context.fillStyle = floor;
    context.fillRect(0, wall, width, height - wall);
    context.fillStyle = "rgb(255 255 255 / 0.85)";
    let y = wall;
    for (let row = 0; row < 9; row++) {
      const next = y + 7 + row * 9;
      const near = (y - wall) / (height - wall);
      const after = (next - wall) / (height - wall);
      const spread = (share: number) => 60 + share * 260;
      for (let tile = -14 + (row % 2); tile < 14; tile += 2) {
        context.beginPath();
        context.moveTo(width / 2 + tile * spread(near), y);
        context.lineTo(width / 2 + (tile + 1) * spread(near), y);
        context.lineTo(width / 2 + (tile + 1) * spread(after), next);
        context.lineTo(width / 2 + tile * spread(after), next);
        context.fill();
      }
      y = next;
    }
  }
  // Circuit lines that turn at 45 degrees, with a pulse running along each.
  for (let index = 0; index < 9; index++) {
    const y = height * (0.08 + scatter(index + 3) * 0.7);
    const x = scatter(index + 21) * width;
    const turn = 30 + scatter(index + 33) * 80;
    const side = index % 2 ? 1 : -1;
    const path = () => {
      context.beginPath();
      context.moveTo(x - side * 420, y);
      context.lineTo(x, y);
      context.lineTo(x + side * turn, y + turn);
      context.lineTo(x + side * (turn + 460), y + turn);
      context.stroke();
    };
    context.lineWidth = 1;
    context.setLineDash([]);
    context.strokeStyle = `rgb(${ink} / ${dark ? 0.12 : 0.14})`;
    path();
    if (y < 290) continue;
    context.lineWidth = 2;
    context.setLineDash([22, 1400]);
    context.lineDashOffset = -((time * 120 + scatter(index) * 1400) % 1422);
    context.strokeStyle = "rgb(24 170 250 / 0.85)";
    path();
  }
  context.setLineDash([]);
  context.strokeStyle = `rgb(${ink} / 0.28)`;
  context.lineWidth = 1;
  for (let index = 0; index < 14; index++) {
    const x = Math.round(scatter(index + 61) * width) + 0.5;
    const y = Math.round(scatter(index + 77) * height * 0.9) + 0.5;
    if (y < 290 && Math.abs(x - width / 2) < 575) continue;
    context.beginPath();
    context.moveTo(x - 5, y);
    context.lineTo(x + 5, y);
    context.moveTo(x, y - 5);
    context.lineTo(x, y + 5);
    context.stroke();
  }
}

const Backdrop = () => <canvas ref={useCanvas(drawOutpost)} />;

// The recruit gate: two plates that part along a zigzag seam of light.
const Cover = () => (
  <>
    <b />
    <i />
    <i />
    <svg viewBox="-60 -60 120 120" fill="none" stroke="currentColor">
      <path d="M0-52 45-26V26L0 52-45 26V-26Z" strokeWidth="7" />
      <path d="M0-33 29-17V17L0 33-29 17V-17Z" strokeWidth="3" />
      <path d="M-10-12 6 0-10 12M4-12 20 0 4 12" strokeWidth="6" />
    </svg>
  </>
);

// The lock turns and splits, and light in the rarity's color comes through.
const Flourish = ({ rarity }: { rarity?: string }) => (
  <div className="nk-lock" data-rarity={rarity}>
    <b />
    <i />
    <i />
    <svg viewBox="-60 -60 120 120" fill="none" stroke="currentColor">
      <circle r="44" strokeWidth="6" strokeDasharray="38 8" />
      <path d="M-58 0H-34M34 0H58M0-58V-34M0 34V58" strokeWidth="5" />
    </svg>
  </div>
);

const style: GameStyle = {
  key: "nikke",
  fonts: ["1em Barlow", "1em Big Shoulders Display"],
  Backdrop,
  Cover,
  coverTimes: [700, 480],
  Flourish,
  flourishTime: 900,
  badges: ["element", "burst"],
  rarity: "rarity",
};
export default style;
