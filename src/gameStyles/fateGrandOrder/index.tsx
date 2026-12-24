import { scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./fateGrandOrder.css";

const day = {
  // From the middle of the globe to its rim.
  sea: ["#1c74cf", "#2f97e6", "#74ccf8", "#d2f3ff"],
  land: "rgb(18 89 176 / 0.69)",
  grid: "rgb(255 255 255 / 0.22)",
  rim: "#fff",
  glow: "108 201 255",
};
const night: typeof day = {
  sea: ["#13244f", "#1a3a7c", "#2a62b4", "#4b8fdc"],
  land: "rgb(9 22 58 / 0.5)",
  grid: "rgb(255 255 255 / 0.1)",
  rim: "#8fc6ff",
  glow: "63 134 224",
};

const turn = Math.PI * 2;

// CHALDEAS, the globe from the Terminal, turning once every eight minutes. The
// white lattice behind it is CSS.
function drawGlobe({ context, width, height, time, dark }: Scene) {
  const { sea, land, grid, rim, glow } = dark ? night : day;
  const radius = Math.max(width * 0.78, height * 0.8);
  const spin = (time / 480) * turn;
  // Never so high that it passes behind the title and buttons.
  context.translate(width / 2, Math.max(320, height * 0.375) + radius);

  const halo = context.createRadialGradient(0, 0, radius, 0, 0, radius + 70);
  halo.addColorStop(0, `rgb(${glow} / 0.6)`);
  halo.addColorStop(0.35, `rgb(${glow} / 0.2)`);
  halo.addColorStop(1, `rgb(${glow} / 0)`);
  context.fillStyle = halo;
  context.fillRect(-width / 2, -radius - 70, width, height);

  const water = context.createRadialGradient(
    0,
    -radius * 0.35,
    radius * 0.2,
    0,
    0,
    radius,
  );
  [0, 0.72, 0.93, 1].forEach((stop, index) =>
    water.addColorStop(stop, sea[index]),
  );
  context.save();
  context.beginPath();
  context.arc(0, 0, radius, 0, turn);
  context.fillStyle = water;
  context.fill();
  context.clip();

  // Rounded coastlines, placed by longitude and latitude so that they turn. The
  // pole leans forward, which bends them along the rim.
  const lean = 0.5;
  context.fillStyle = land;
  for (let mass = 0; mass < 20; mass++) {
    const longitude = mass * 2.4 + spin;
    const latitude = 0.3 + scatter(mass + 30) * 0.75;
    const size = 0.07 + scatter(mass + 60) * 0.11;
    // Land fades in from the rim, where it would only show as a sliver.
    const facing =
      Math.sin(latitude) * Math.sin(lean) +
      Math.cos(latitude) * Math.cos(longitude) * Math.cos(lean);
    if (facing < 0.1) continue;
    context.globalAlpha = Math.min(1, (facing - 0.1) / 0.25);
    const points = Array.from({ length: 22 }, (_, index) => {
      const angle = (index / 22) * turn;
      const reach = size * (0.65 + scatter(mass * 31 + index) * 0.5);
      const east =
        longitude + (Math.cos(angle) * reach * 1.7) / Math.cos(latitude);
      const north = latitude + Math.sin(angle) * reach * 0.8;
      const x = Math.cos(north) * Math.sin(east);
      const near = Math.cos(north) * Math.cos(east);
      const y = Math.sin(north) * Math.cos(lean) - near * Math.sin(lean);
      const depth = Math.sin(north) * Math.sin(lean) + near * Math.cos(lean);
      // What has gone around the back gathers at the rim.
      const scale = depth > 0 ? radius : radius / Math.hypot(x, y);
      return [x * scale, -y * scale] as const;
    });
    context.beginPath();
    points.forEach(([x, y], index) => {
      const [nextX, nextY] = points[(index + 1) % points.length];
      const middle = [(x + nextX) / 2, (y + nextY) / 2] as const;
      if (index) context.quadraticCurveTo(x, y, ...middle);
      else {
        const [lastX, lastY] = points[points.length - 1];
        context.moveTo((lastX + x) / 2, (lastY + y) / 2);
        context.quadraticCurveTo(x, y, ...middle);
      }
    });
    context.fill();
  }

  context.globalAlpha = 1;

  context.strokeStyle = grid;
  context.lineWidth = 1.2;
  for (let line = 0; line < 18; line++) {
    const longitude = (line / 18) * turn + spin;
    if (Math.cos(longitude) < 0) continue;
    const across = Math.sin(longitude);
    context.beginPath();
    context.ellipse(
      0,
      0,
      Math.abs(across) * radius,
      radius,
      0,
      -turn / 4,
      turn / 4,
      across < 0,
    );
    context.stroke();
  }
  for (let ring = 1; ring < 7; ring++) {
    context.beginPath();
    context.arc(0, 0, radius * (1 - ring * 0.09), 0, turn);
    context.stroke();
  }
  context.restore();

  context.strokeStyle = rim;
  context.lineWidth = 2.5;
  context.beginPath();
  context.arc(0, 0, radius, 0, turn);
  context.stroke();
}

const Backdrop = () => <canvas ref={useCanvas(drawGlobe)} />;

// The summon, in the game's order: a star, three rings of light, which always
// mean a Servant, then a pillar.
const Cover = () => (
  <>
    <u />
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
        <path d="M6 6H78V110H6ZM42 24 63 58 42 92 21 58ZM42 36 55 58 42 80 29 58Z" />
      </svg>
    </div>
  </div>
);

const style: GameStyle = {
  key: "fgo",
  fonts: ["1em Alegreya Sans", "1em Marcellus"],
  Backdrop,
  Cover,
  coverTimes: [900, 480],
  Flourish,
  flourishTime: 1000,
  badges: ["class"],
  rarity: "rarity",
};
export default style;
