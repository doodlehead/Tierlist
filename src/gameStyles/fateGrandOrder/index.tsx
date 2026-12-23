import { glow, scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./fateGrandOrder.css";

// The summoning circle, turning ring by ring.
function drawCircle(
  { context, time }: Scene,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
) {
  const ring = (share: number, dash: number[], width = 1) => {
    context.lineWidth = width;
    context.setLineDash(dash);
    context.beginPath();
    context.arc(0, 0, radius * share, 0, Math.PI * 2);
    context.stroke();
  };
  context.save();
  context.translate(x, y);
  context.strokeStyle = `rgb(${color} / ${alpha})`;
  context.rotate(time / 60);
  ring(1, []);
  ring(0.94, [3, 11, 14, 9, 2, 7], 11);
  ring(0.88, []);
  context.setLineDash([]);
  context.lineWidth = 1;
  for (let turn = 0; turn < 3; turn++) {
    context.rotate(Math.PI / 6);
    const side = radius * 0.88 * Math.SQRT2;
    context.strokeRect(-side / 2, -side / 2, side, side);
  }
  context.rotate(-time / 24);
  ring(0.6, []);
  ring(0.55, [1, 8], 8);
  ring(0.32, []);
  ring(0.29, [20, 12], 2);
  context.restore();
}

// Chaldea. A white lattice by day, and by night the summoning room, where light
// runs along the circuits.
function drawChaldea(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = Math.max(width, height);
  const step = 87;
  if (dark) {
    glow(scene, width * 0.5, height * 1.05, size * 0.55, "22 172 226", 0.6);
    glow(scene, width * 0.12, -40, size * 0.42, "31 128 200", 0.55);
    for (let index = 0; index < 26; index++) {
      const y = (Math.floor(scatter(index) * 24) + 0.5) * (height / 24);
      const from = scatter(index + 50) * width * 0.8;
      const run = 90 + scatter(index + 70) * 260;
      const drop = (scatter(index + 90) > 0.5 ? 1 : -1) * height * 0.06;
      const trace = () => {
        context.beginPath();
        context.moveTo(from, y);
        context.lineTo(from + run, y);
        context.lineTo(from + run + Math.abs(drop), y + drop);
        context.lineTo(from + run + 220, y + drop);
        context.stroke();
      };
      context.lineWidth = 1;
      context.setLineDash([]);
      context.strokeStyle = "rgb(120 226 255 / 0.17)";
      trace();
      context.lineWidth = 1.6;
      context.strokeStyle = "rgb(170 250 255 / 0.75)";
      context.setLineDash([26, 900]);
      context.lineDashOffset = -((time * 90 + scatter(index + 20) * 900) % 926);
      trace();
    }
    context.setLineDash([]);
  } else {
    glow(scene, width * 0.5, -60, size * 0.5, "170 208 240", 0.7);
    glow(scene, width * 0.9, height, size * 0.4, "196 226 244", 0.6);
    context.strokeStyle = "rgb(118 148 186 / 0.17)";
    context.lineWidth = 1;
    context.beginPath();
    for (let x = -height; x < width + height; x += step) {
      context.moveTo(x, 0);
      context.lineTo(x + height, height);
      context.moveTo(x, 0);
      context.lineTo(x - height, height);
    }
    context.stroke();
  }
  const color = dark ? "150 246 255" : "74 124 180";
  drawCircle(
    scene,
    width * 0.5,
    height * 0.56,
    Math.max(330, Math.min(width * 0.62, height * 0.86)),
    color,
    dark ? 0.32 : 0.2,
  );
  for (let index = 0; index < 60; index++) {
    const depth = 0.3 + scatter(index) * 0.7;
    const rise = (scatter(index + 11) + (time * depth) / 40) % 1;
    const x = scatter(index + 31) * width + Math.sin(time / 3 + index) * 8;
    const side = depth * 2.6;
    context.fillStyle = `rgb(${color} / ${Math.sin(rise * Math.PI) * 0.75})`;
    context.fillRect(x, height * (1 - rise), side, side);
  }
}

const Backdrop = () => <canvas ref={useCanvas(drawChaldea)} />;

// Three rings of light, which always mean a Servant.
const Cover = () => (
  <>
    <i />
    <i />
    <i />
    <b />
  </>
);

// The class card turns over as the rings leave it.
const Flourish = ({ rarity }: { rarity?: string }) => (
  <div className="fg-summon" data-rarity={rarity}>
    <i />
    <i />
    <i />
    <div>
      <svg viewBox="0 0 84 116" preserveAspectRatio="none">
        <path d="M6 6H78V110H6Z" />
        <path d="M10 10H74V106H10ZM42 18 66 58 42 98 18 58ZM42 32 57 58 42 84 27 58Z" />
        <path d="M10 26A16 16 0 0 0 26 10M58 10A16 16 0 0 0 74 26M74 90A16 16 0 0 0 58 106M26 106A16 16 0 0 0 10 90" />
      </svg>
    </div>
  </div>
);

const style: GameStyle = {
  key: "fgo",
  Backdrop,
  Cover,
  coverTimes: [900, 480],
  Flourish,
  flourishTime: 1000,
  badges: ["class"],
  rarity: "rarity",
};
export default style;
