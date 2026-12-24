import { glow, scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./starRail.css";

// A star chart. Orbits turn slowly around the title, and a planet's edge glows
// under the board.
function drawChart(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = Math.max(width, height);
  if (dark) {
    glow(scene, width * 0.82, height * 0.28, size * 0.42, "52 84 150", 0.4);
    glow(scene, width * 0.4, height * 0.7, size * 0.4, "84 62 150", 0.3);
    glow(scene, width * 0.05, height * 0.2, size * 0.3, "30 70 130", 0.35);
  } else {
    glow(scene, width * 0.85, height * 0.2, size * 0.4, "188 204 236", 0.75);
    glow(scene, width * 0.2, height * 0.8, size * 0.42, "214 204 236", 0.6);
  }
  const ink = dark ? "255 255 255" : "40 48 70";
  for (let index = 0; index < 150; index++) {
    const x =
      (scatter(index) * width + time * (0.4 + scatter(index + 7))) % width;
    const y = scatter(index + 300) * height;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 0.9 + index * 3);
    const side = index % 17 === 0 ? 2 : 1;
    context.fillStyle = `rgb(${ink} / ${twinkle * (dark ? 0.75 : 0.28)})`;
    context.fillRect(x, y, side, side);
  }

  const brass = dark ? "228 204 150" : "128 98 44";
  const centerX = width * 0.13;
  const centerY = Math.min(height * 0.2, 190);
  const orbits = [0.13, 0.21, 0.3, 0.42];
  orbits.forEach((share, index) => {
    const radius = Math.max(150, size * share);
    const turn = (time / (26 + index * 14)) * (index % 2 ? -1 : 1);
    context.save();
    context.translate(centerX, centerY);
    context.rotate(-0.32);
    context.strokeStyle = `rgb(${brass} / ${dark ? 0.17 : 0.22})`;
    context.lineWidth = 1;
    context.setLineDash(index === 1 ? [2, 7] : []);
    context.beginPath();
    context.ellipse(0, 0, radius, radius * 0.42, 0, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = `rgb(${brass} / 0.75)`;
    context.beginPath();
    const x = Math.cos(turn + index * 2) * radius;
    const y = Math.sin(turn + index * 2) * radius * 0.42;
    context.arc(x, y, index === 2 ? 3.5 : 2.2, 0, Math.PI * 2);
    context.fill();
    context.restore();
  });

  // The planet.
  const radius = width * 1.5;
  const top = height * 0.9;
  const planet = context.createRadialGradient(
    width / 2,
    top + radius,
    radius - 90,
    width / 2,
    top + radius,
    radius + 60,
  );
  const rim = dark ? "196 178 255" : "255 255 255";
  planet.addColorStop(
    0,
    dark ? "rgb(40 42 86 / 0.7)" : "rgb(196 202 222 / 0.7)",
  );
  planet.addColorStop(
    0.55,
    dark ? "rgb(84 80 150 / 0.8)" : "rgb(222 226 240 / 0.8)",
  );
  planet.addColorStop(0.595, `rgb(${rim} / 0.95)`);
  planet.addColorStop(0.63, `rgb(${rim} / 0.3)`);
  planet.addColorStop(1, `rgb(${rim} / 0)`);
  context.fillStyle = planet;
  context.fillRect(0, top - 70, width, height - top + 70);
}

const Backdrop = () => <canvas ref={useCanvas(drawChart)} />;

const Compass = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor">
    <circle cx="60" cy="60" r="54" />
    <circle cx="60" cy="60" r="46" strokeDasharray="1.5 6" strokeWidth="3" />
    <circle cx="60" cy="60" r="30" />
    <path
      d="M60 8 66 54 112 60 66 66 60 112 54 66 8 60 54 54Z"
      fill="currentColor"
      stroke="none"
    />
    <circle cx="60" cy="6" r="3.5" fill="currentColor" stroke="none" />
    <circle cx="60" cy="114" r="3.5" fill="currentColor" stroke="none" />
  </svg>
);

// The Express closes its doors, splits the light like a warp, and opens them.
const Cover = () => (
  <>
    <i className="sr-door" />
    <i className="sr-door" />
    <b className="sr-flare" />
    <span className="sr-seal">
      <Compass />
      <Compass />
      <Compass />
    </span>
  </>
);

// A warp card slams in at an angle, trailing red and blue, and snaps straight.
const Flourish = ({ rarity }: { rarity?: string }) => (
  <div className="sr-warp" data-rarity={rarity}>
    <i />
    <i />
    <i />
    <b />
  </div>
);

const style: GameStyle = {
  key: "starrail",
  fonts: ["1em Barlow", "bold 1em Barlow"],
  Backdrop,
  Cover,
  coverTimes: [820, 520],
  Flourish,
  flourishTime: 900,
  badges: ["type", "path"],
  rarity: "rarity",
};
export default style;
