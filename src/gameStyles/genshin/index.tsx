import { genshinImpact } from "../../utils/gachaFilters";
import type { GameStyle } from "../gameStyle";
import { glow, scatter } from "../draw";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./genshin.css";

const elements = genshinImpact.groups[0].options;

// The archive's sky. Glints rise slowly past soft clouds of light.
function drawSky(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = Math.max(width, height);
  const clouds = dark
    ? ["92 74 190", "58 150 214", "40 70 160", "120 96 210"]
    : ["255 255 255", "255 250 236", "255 255 255", "226 240 255"];
  clouds.forEach((color, index) => {
    const sway = Math.sin(time / 19 + index * 1.7) * 0.05;
    const x = width * (0.12 + index * 0.27 + sway);
    const y = height * (0.2 + scatter(index + 3) * 0.6 - sway * 0.6);
    const reach = size * (0.26 + scatter(index + 9) * 0.16);
    glow(scene, x, y, reach, color, dark ? 0.3 : 0.62);
  });
  for (let index = 0; index < 54; index++) {
    const depth = 0.35 + scatter(index) * 0.65;
    const rise = (scatter(index + 100) + (time * depth) / 90) % 1;
    const drift = Math.sin(time / 7 + index) * 14 * depth;
    const x = scatter(index + 200) * width + drift;
    const y = height * (1.05 - rise * 1.1);
    const twinkle = 0.45 + 0.55 * Math.sin(time * (0.6 + depth) + index * 2);
    const warm = index % 4 === 0;
    const color = dark
      ? warm
        ? "255 190 110"
        : "150 232 255"
      : warm
        ? "226 168 74"
        : "255 255 255";
    // Every ninth one is close to the camera and out of focus.
    if (index % 9 === 0) {
      glow(scene, x, y, 26 + depth * 34, color, 0.1 + twinkle * 0.08);
      continue;
    }
    const side = 1.4 + depth * 2.2;
    context.save();
    context.translate(x, y);
    context.rotate(0.5 + index);
    context.fillStyle = `rgb(${color} / ${Math.max(0.12, twinkle) * depth})`;
    context.fillRect(-side / 2, -side / 2, side, side);
    context.restore();
  }
}

const Backdrop = () => <canvas ref={useCanvas(drawSky)} />;

// The loading screen, where the seven elements fill in from the left.
const Cover = () => (
  <div className="gi-elements">
    {elements.map(({ value, icon }, index) => (
      <span key={value} style={{ animationDelay: `${120 + index * 60}ms` }}>
        <img src={icon} alt="" />
      </span>
    ))}
  </div>
);

const Star = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 24 24">
    <path d="M12 0C12.8 7.6 16.4 11.2 24 12 16.4 12.8 12.8 16.4 12 24 11.2 16.4 7.6 12.8 0 12 7.6 11.2 11.2 7.6 12 0Z" />
  </svg>
);

// The pillar of light that carries a wish result, in its rarity's color.
const Flourish = ({ rarity }: { rarity?: string }) => (
  <div className="gi-wish" data-rarity={rarity}>
    <i />
    <b />
    <Star className="gi-star" />
    <Star className="gi-star" />
    <Star className="gi-star" />
  </div>
);

const style: GameStyle = {
  key: "genshin",
  fonts: ["1em Philosopher"],
  Backdrop,
  Cover,
  coverTimes: [780, 420],
  Flourish,
  flourishTime: 1100,
  badges: ["element"],
  rarity: "rarity",
};
export default style;
