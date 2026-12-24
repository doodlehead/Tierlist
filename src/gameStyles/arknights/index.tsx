import { glow, scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./arknights.css";

// A landship corridor out of focus, behind survey lines and drifting shards.
function drawCorridor(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = Math.max(width, height);
  // Lit panels receding to one side.
  for (let index = 0; index < 9; index++) {
    const near = index / 8;
    const x = width * (0.02 + near ** 1.5 * 0.98);
    const span = 30 + near * 130;
    const slope = near * 90;
    const fill = context.createLinearGradient(x, 0, x + span, 0);
    const tone = dark ? "96 116 126" : "255 255 255";
    fill.addColorStop(0, `rgb(${tone} / 0)`);
    fill.addColorStop(0.5, `rgb(${tone} / ${dark ? 0.16 : 0.5})`);
    fill.addColorStop(1, `rgb(${tone} / 0)`);
    context.fillStyle = fill;
    context.beginPath();
    context.moveTo(x, height * 0.2 - slope);
    context.lineTo(x + span, height * 0.2 - slope * 1.3);
    context.lineTo(x + span, height * 0.8 + slope * 1.3);
    context.lineTo(x, height * 0.8 + slope);
    context.fill();
  }
  glow(
    scene,
    width * 0.84,
    height * 0.3,
    size * 0.36,
    dark ? "6 120 168" : "214 236 242",
    dark ? 0.3 : 0.8,
  );
  if (!dark) glow(scene, 0, height, size * 0.45, "120 146 156", 0.5);

  // Guide lines cross the page with a square at each crossing.
  const ink = dark ? "255 255 255" : "40 52 58";
  context.strokeStyle = `rgb(${ink} / 0.13)`;
  context.fillStyle = `rgb(${ink} / 0.4)`;
  context.lineWidth = 1;
  const columns = [Math.max(24, width / 2 - 640), width / 2 + 640];
  const lines = [0.13, 0.62, 0.93];
  for (const x of columns) {
    context.strokeRect(Math.round(x) + 0.5, -2, 0.01, height + 4);
  }
  for (const share of lines) {
    const y = Math.round(height * share) + 0.5;
    context.strokeRect(-2, y, width + 4, 0.01);
    for (const x of columns) {
      context.fillRect(Math.round(x) - 2, y - 2.5, 5, 5);
    }
  }
  for (let y = 0; y < height; y += 11) {
    context.fillStyle = `rgb(${ink} / 0.2)`;
    context.fillRect(8, y, Math.round(y / 11) % 5 ? 5 : 11, 1);
  }

  // Shards.
  for (let index = 0; index < 34; index++) {
    const depth = 0.25 + scatter(index) * 0.75;
    const rise = (scatter(index + 14) + (time * depth) / 110) % 1;
    const x = scatter(index + 44) * width + Math.sin(time / 6 + index) * 20;
    const reach = depth * (index % 7 ? 9 : 24);
    context.save();
    context.translate(x, height * (1.06 - rise * 1.12));
    context.rotate(time * 0.12 * (index % 2 ? 1 : -1) + index);
    context.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(time * 0.3 + index)));
    context.fillStyle =
      index % 9 === 0
        ? "rgb(24 209 255 / 0.55)"
        : `rgb(${ink} / ${dark ? 0.2 : 0.16})`;
    context.beginPath();
    context.moveTo(0, -reach);
    context.lineTo(reach * 0.8, reach * 0.7);
    context.lineTo(-reach * 0.5, reach * 0.5);
    context.fill();
    context.restore();
  }
}

const Backdrop = () => <canvas ref={useCanvas(drawCorridor)} />;

// The headhunting bag. The zip runs across, light leaks out, and it opens.
const Cover = () => (
  <>
    <i />
    <i />
    <b />
    <span />
  </>
);

// An operator steps out of the dark into floodlights, and the stars count up.
const Flourish = ({ rarity = "6" }: { rarity?: string }) => (
  <div className="ak-reveal" data-rarity={rarity}>
    <i />
    <b />
    <span>
      {Array.from({ length: Number(rarity) }, (_, index) => (
        <svg
          key={index}
          viewBox="0 0 20 20"
          style={{ animationDelay: `${220 + index * 55}ms` }}
        >
          <path d="m10 1 2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L10 15l-5.6 3.2 1.3-6.3L1 7.6l6.3-.7Z" />
        </svg>
      ))}
    </span>
  </div>
);

const style: GameStyle = {
  key: "arknights",
  fonts: ["1em Noto Sans", "1em Oswald"],
  Backdrop,
  Cover,
  coverTimes: [760, 520],
  Flourish,
  flourishTime: 1150,
  badges: ["class"],
  rarity: "rarity",
};
export default style;
