import { glow, scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./blueArchive.css";

function triangle({ context }: Scene, x: number, y: number, reach: number) {
  context.beginPath();
  for (let corner = 0; corner < 3; corner++) {
    const angle = (corner / 3) * Math.PI * 2 - Math.PI / 2;
    context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  context.closePath();
}

// A clear sky over Kivotos: glass triangles, and halos hanging in the air.
function drawSky(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = Math.max(width, height);
  glow(
    scene,
    width * 0.86,
    height * 0.1,
    size * 0.46,
    dark ? "60 120 200" : "255 226 244",
    dark ? 0.4 : 0.85,
  );
  glow(
    scene,
    width * 0.06,
    height * 0.7,
    size * 0.42,
    dark ? "92 84 180" : "168 226 255",
    dark ? 0.34 : 0.8,
  );
  for (let index = 0; index < 26; index++) {
    const depth = 0.25 + scatter(index) * 0.75;
    const rise = (scatter(index + 12) + (time * depth) / 210) % 1;
    const reach = 26 + scatter(index + 25) * 150 * depth;
    const x = scatter(index + 37) * width + Math.sin(time / 11 + index) * 16;
    const y = height * 1.2 - rise * height * 1.4;
    const shown = Math.sin(rise * Math.PI);
    context.save();
    context.translate(x, y);
    if (index % 2) context.rotate(Math.PI);
    triangle(scene, 0, 0, reach);
    const color = dark
      ? "120 190 255"
      : index % 3
        ? "255 255 255"
        : "120 206 250";
    context.fillStyle = `rgb(${color} / ${shown * (dark ? 0.09 : 0.34)})`;
    context.fill();
    context.strokeStyle = `rgb(${dark ? "170 220 255" : "255 255 255"} / ${shown * 0.35})`;
    context.stroke();
    context.restore();
  }
  // Two halos, seen at an angle.
  [
    [0.9, 0.24, 130, "255 176 214"],
    [0.07, 0.42, 96, "92 203 255"],
  ].forEach(([left, top, radius, color], index) => {
    context.save();
    context.translate(
      width * Number(left),
      height * Number(top) + Math.sin(time * 0.7 + index * 2) * 7,
    );
    context.rotate(-0.2 + index * 0.35);
    context.scale(1, 0.34);
    context.rotate(time * (index ? -0.12 : 0.1));
    context.strokeStyle = `rgb(${color} / ${dark ? 0.6 : 0.75})`;
    const reach = Number(radius);
    context.lineWidth = 7;
    context.beginPath();
    context.arc(0, 0, reach, 0, Math.PI * 2);
    context.stroke();
    context.lineWidth = 3;
    context.setLineDash([reach * 0.5, reach * 0.28]);
    context.beginPath();
    context.arc(0, 0, reach * 0.72, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = context.strokeStyle;
    for (let point = 0; point < 4; point++) {
      context.rotate(Math.PI / 2);
      triangle(scene, 0, -reach * 1.16, 15);
      context.fill();
    }
    context.restore();
  });
}

const Backdrop = () => <canvas ref={useCanvas(drawSky)} />;

const Halo = () => (
  <svg viewBox="-60 -60 120 120" fill="none" stroke="currentColor">
    <circle r="40" strokeWidth="5" />
    <circle r="27" strokeWidth="2.5" strokeDasharray="22 12" />
    <path d="M0-58V-46M0 46V58M-58 0H-46M46 0H58" strokeWidth="5" />
    <path d="M0-14 12 7H-12Z" strokeWidth="2.5" />
  </svg>
);

// Clear sky opens out from the middle, and a halo turns while it loads.
const Cover = () => (
  <div className="ba-sky">
    {Array.from({ length: 14 }, (_, index) => (
      <i
        key={index}
        style={{
          left: `${scatter(index) * 100}%`,
          top: `${scatter(index + 20) * 100}%`,
          width: `${10 + scatter(index + 40) * 26}vmin`,
          rotate: index % 2 ? "180deg" : undefined,
        }}
      />
    ))}
    <Halo />
  </div>
);

// The application form comes down on the desk, turns over, and clears.
const Flourish = ({ rarity }: { rarity?: string }) => (
  <div className="ba-form" data-rarity={rarity}>
    <div>
      <Halo />
    </div>
    {Array.from({ length: 9 }, (_, index) => {
      const angle = (index / 9) * Math.PI * 2;
      return (
        <i
          key={index}
          style={{
            translate: `${Math.cos(angle) * 82}px ${Math.sin(angle) * 82}px`,
            rotate: `${index * 47}deg`,
          }}
        />
      );
    })}
  </div>
);

const style: GameStyle = {
  key: "bluearchive",
  fonts: ["1em Noto Sans"],
  Backdrop,
  Cover,
  coverTimes: [820, 460],
  Flourish,
  flourishTime: 1000,
  badges: ["attack", "role"],
  rarity: "stars",
};
export default style;
