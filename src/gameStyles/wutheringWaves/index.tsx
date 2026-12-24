import { glow, scatter } from "../draw";
import type { GameStyle } from "../gameStyle";
import { useCanvas, type Scene } from "../useCanvas";
import "../base.css";
import "./wutheringWaves.css";

// A cold night over still water. Sound moves through it as fine lines.
function drawResonance(scene: Scene) {
  const { context, width, height, time, dark } = scene;
  const size = Math.max(width, height);
  const clouds = dark
    ? ["92 108 142", "58 72 104", "150 164 190", "80 94 124"]
    : ["255 255 255", "190 205 226", "255 255 255", "240 236 220"];
  clouds.forEach((color, index) => {
    const x = ((scatter(index + 1) + time / 260) % 1.4) * width - width * 0.2;
    context.save();
    context.translate(0, height * (0.34 + index * 0.17));
    context.scale(1, 0.24);
    glow(scene, x, 0, size * 0.42, color, dark ? 0.34 : 0.6);
    context.restore();
  });
  const star = dark ? "226 236 255" : "92 108 138";
  for (let index = 0; index < 90; index++) {
    const twinkle = 0.5 + 0.5 * Math.sin(time * 0.8 + index * 2.3);
    context.fillStyle = `rgb(${star} / ${twinkle * (dark ? 0.8 : 0.34)})`;
    const y = scatter(index + 400) ** 1.6 * height * 0.8;
    context.fillRect(scatter(index) * width, y, 1.3, 1.3);
  }

  // The resonance chain: an arc with a four-pointed node at each step.
  const gold = dark ? "236 220 160" : "128 108 48";
  const centerX = width * 0.84;
  const centerY = height * 0.34;
  const radius = Math.min(430, size * 0.32);
  // Only the near side shows, so it never reads as a planet's orbit.
  const from = Math.PI * 0.62;
  const span = Math.PI * 0.86;
  context.strokeStyle = `rgb(${gold} / 0.24)`;
  context.lineWidth = 1;
  context.beginPath();
  context.arc(centerX, centerY, radius, from, from + span);
  context.stroke();
  for (let index = 0; index < 4; index++) {
    const share = (index / 4 + time / 400) % 1;
    const angle = from + share * span;
    context.save();
    context.translate(
      centerX + Math.cos(angle) * radius,
      centerY + Math.sin(angle) * radius,
    );
    context.fillStyle = `rgb(${gold} / ${0.7 * Math.sin(share * Math.PI)})`;
    context.beginPath();
    for (let point = 0; point < 8; point++) {
      const reach = point % 2 ? 2.4 : 11;
      const turn = (point / 8) * Math.PI * 2;
      context.lineTo(Math.cos(turn) * reach, Math.sin(turn) * reach);
    }
    context.fill();
    context.restore();
  }

  // The wave, swelling and settling like a held note.
  const swell = 0.6 + 0.4 * Math.sin(time * 0.35);
  for (let line = 0; line < 13; line++) {
    const share = line / 12 - 0.5;
    context.strokeStyle = `rgb(${dark ? "214 226 246" : "70 92 134"} / ${
      (0.5 - Math.abs(share)) * (dark ? 1.3 : 1) + 0.08
    })`;
    context.beginPath();
    for (let x = 0; x <= width + 8; x += 8) {
      const along = x / width;
      const edge = Math.sin(along * Math.PI) ** 1.5;
      const wave =
        Math.sin(along * 11 + time * 0.55) * 0.55 +
        Math.sin(along * 23 - time * 0.8) * 0.28 +
        Math.sin(along * 5 + time * 0.2) * 0.4;
      const y = height * 0.84 + wave * edge * swell * share * 300;
      context.lineTo(x, y);
    }
    context.stroke();
  }
}

const Backdrop = () => <canvas ref={useCanvas(drawResonance)} />;

// The screen closes along a line, a note sounds, and it parts again.
const Cover = () => (
  <>
    <i className="ww-half" />
    <i className="ww-half" />
    <div className="ww-note">
      {Array.from({ length: 61 }, (_, index) => {
        const edge = Math.sin((index / 60) * Math.PI) ** 2;
        return (
          <b
            key={index}
            style={{
              height: `${8 + edge * scatter(index) * 300}px`,
              animationDelay: `${200 + Math.abs(index - 30) * 9}ms`,
            }}
          />
        );
      })}
    </div>
  </>
);

// Sound leaves the card in rings.
const Flourish = ({ rarity }: { rarity?: string }) => (
  <div className="ww-ring" data-rarity={rarity}>
    <i />
    <i />
    <i />
    <svg viewBox="-50 -50 100 100">
      <path d="M0-50C2-10 10-2 50 0 10 2 2 10 0 50-2 10-10 2-50 0-10-2-2-10 0-50Z" />
    </svg>
  </div>
);

const style: GameStyle = {
  key: "wuwa",
  fonts: ["1em Alata"],
  Backdrop,
  Cover,
  coverTimes: [820, 560],
  Flourish,
  flourishTime: 1000,
  badges: ["attribute"],
  rarity: "rarity",
};
export default style;
