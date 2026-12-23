import { scatter } from "../draw";

// One thing that players of each game know by sight, drawn from scratch. Every
// drawing fills the whole switch. The part marked data-spark is what someone
// operates, and where the change to the page starts from.

const fourPoint = (reach: number, waist = reach * 0.13) =>
  `M0-${reach}C${waist}-${waist * 2} ${waist * 2}-${waist} ${reach} 0 ${waist * 2} ${waist} ${waist} ${waist * 2} 0 ${reach}-${waist} ${waist * 2}-${waist * 2} ${waist}-${reach} 0-${waist * 2}-${waist}-${waist}-${waist * 2} 0-${reach}Z`;

// A star over the night sky. It shoots across, and the sky turns gold.
export const Wish = () => (
  <>
    <defs>
      <linearGradient id="gi-night" x2="0" y2="1">
        <stop stopColor="#20205c" />
        <stop offset="1" stopColor="#3f64a4" />
      </linearGradient>
      <linearGradient id="gi-dawn">
        <stop offset=".35" stopColor="#7a5a9a" stopOpacity="0" />
        <stop offset=".8" stopColor="#d08a4e" />
        <stop offset="1" stopColor="#ffd98c" />
      </linearGradient>
      <linearGradient id="gi-tail">
        <stop stopColor="#ffe9b0" stopOpacity="0" />
        <stop offset="1" stopColor="#fff6dc" />
      </linearGradient>
      <path
        id="gi-plate"
        d="M11 1H213A10 10 0 0 0 223 11V47A10 10 0 0 0 213 57H11A10 10 0 0 0 1 47V11A10 10 0 0 0 11 1Z"
      />
    </defs>
    <use href="#gi-plate" fill="url(#gi-night)" />
    <use href="#gi-plate" className="sw-gi-dawn" fill="url(#gi-dawn)" />
    {Array.from({ length: 11 }, (_, index) => (
      <circle
        key={index}
        cx={164 + scatter(index) * 50}
        cy={9 + scatter(index + 30) * 40}
        r={0.5 + scatter(index + 60) * 0.6}
        fill="#fff"
        opacity=".6"
      />
    ))}
    <path
      className="sw-gi-tail"
      d="M112 50 188 22 190 28Z"
      fill="url(#gi-tail)"
    />
    <use href="#gi-plate" fill="none" stroke="#d9c896" strokeWidth="2" />
    <path
      d="M14 5H210A13 13 0 0 0 219 14V44A13 13 0 0 0 210 53H14A13 13 0 0 0 5 44V14A13 13 0 0 0 14 5Z"
      fill="none"
      stroke="#d9c896"
      strokeOpacity=".5"
    />
    <g className="sw-gi-star" data-spark="">
      <circle r="15" fill="#fff" opacity=".12" />
      <path d={fourPoint(17)} />
    </g>
  </>
);

// A ticket. Its stub tears away, and a star is punched through the card.
export const Ticket = () => (
  <>
    <path
      className="sw-sr-card"
      d="M58.5.5H207A16.5 16.5 0 0 1 223.5 17V57.5H58.5V51A5 5 0 0 0 58.5 41V17A5 5 0 0 0 58.5 7Z"
    />
    <path
      d="M176 57 208 25M184 57 216 25M192 57 223 26"
      stroke="#17161b"
      strokeOpacity=".16"
    />
    <path className="sw-sr-base" d="M58.5 53.5H223V57H58.5Z" />
    <path className="sw-sr-chad" d={fourPoint(11)} />
    <path className="sw-sr-hole" data-spark="" d={fourPoint(11)} />
    <g className="sw-sr-stub">
      <path
        d="M.5.5H57.5V7A5 5 0 0 0 57.5 17V41A5 5 0 0 0 57.5 51V57.5H.5Z"
        fill="#17161b"
        stroke="#4a4752"
      />
      <g
        className="sw-sr-dial"
        fill="none"
        stroke="#e9d3a0"
        transform="translate(28 29)"
      >
        <circle r="19" />
        <circle r="15.5" strokeWidth="2" strokeDasharray="1 3.06" />
        <path d={fourPoint(14, 2.6)} fill="#e9d3a0" stroke="none" />
        <circle cy="-19" r="2.2" fill="#e9d3a0" stroke="none" />
        <circle cy="19" r="2.2" fill="#e9d3a0" stroke="none" />
      </g>
    </g>
    <path
      className="sw-sr-perforation"
      d="M58 19V40"
      stroke="#8b8fa0"
      strokeWidth="1.5"
      strokeDasharray="2 2.5"
    />
  </>
);

// An old television. It wakes up and looks back.
export const Television = () => (
  <>
    <defs>
      <clipPath id="zz-glass">
        <rect x="10" y="9" width="58" height="40" rx="11" />
      </clipPath>
      <pattern id="zz-lines" width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 3H4" stroke="#0c0c0c" strokeOpacity=".2" />
      </pattern>
    </defs>
    <g
      className="sw-zz-antenna"
      stroke="#6d6d68"
      strokeWidth="2.5"
      fill="#6d6d68"
    >
      <path d="M40 2 26-11" />
      <circle cx="26" cy="-11" r="1.6" />
    </g>
    <g
      className="sw-zz-antenna"
      stroke="#6d6d68"
      strokeWidth="2.5"
      fill="#6d6d68"
    >
      <path d="M40 2 58-9" />
      <circle cx="58" cy="-9" r="1.6" />
    </g>
    <rect
      x="1"
      y="1"
      width="222"
      height="56"
      rx="16"
      fill="#161617"
      stroke="#77776f"
      strokeWidth="2"
    />
    <rect x="7" y="6" width="64" height="46" rx="14" fill="#2f2f31" />
    <g clipPath="url(#zz-glass)" data-spark="">
      <rect x="10" y="9" width="58" height="40" fill="#0a0d0c" />
      <g className="sw-zz-picture">
        <rect x="10" y="9" width="58" height="40" fill="#d5e300" />
        <rect
          className="sw-zz-eye"
          x="27"
          y="20"
          width="7"
          height="17"
          rx="3.5"
          fill="#0c0c0c"
        />
        <rect
          className="sw-zz-eye"
          x="44"
          y="20"
          width="7"
          height="17"
          rx="3.5"
          fill="#0c0c0c"
        />
        <rect x="10" y="9" width="58" height="40" fill="url(#zz-lines)" />
      </g>
      <path d="M18 9H34L18 49H4Z" fill="#fff" opacity=".1" />
    </g>
    <g className="sw-zz-knob">
      <circle cx="205" cy="20" r="7.5" fill="#2f2f31" stroke="#77776f" />
      <path d="M205 14.5V20" stroke="#fff" strokeWidth="2.5" />
    </g>
    <path
      d="M198 35H212M198 40H212M198 45H212"
      stroke="#77776f"
      strokeWidth="1.5"
    />
  </>
);

// The fan of lines that a note leaves in the air.
const soundLines = Array.from({ length: 7 }, (_, line) => {
  const share = (line - 3) / 3;
  return Array.from({ length: 37 }, (_, step) => {
    const along = step / 36;
    const wave = Math.sin(along * 15) * 0.7 + Math.sin(along * 29) * 0.3;
    const height = wave * Math.sin(along * Math.PI) ** 1.4 * share * 18;
    return `${(158 + along * 56).toFixed(1)},${height.toFixed(1)}`;
  }).join(" ");
});

// A still line beside a resonance node. The node lights, and the line sounds.
export const Note = () => (
  <>
    <defs>
      <linearGradient id="ww-sky" x2="0" y2="1">
        <stop stopColor="#0d1530" />
        <stop offset="1" stopColor="#3d5284" />
      </linearGradient>
    </defs>
    <path
      d="M15 1H209L223 29 209 57H15L1 29Z"
      fill="url(#ww-sky)"
      stroke="#cdbb7c"
      strokeWidth="1.5"
    />
    <path
      d="M17.5 5H206.5L218.5 29 206.5 53H17.5L5.5 29Z"
      fill="none"
      stroke="#cdbb7c"
      strokeOpacity=".4"
    />
    <path
      d="M158 37H214M158 37 155 34 152 37 155 40Z"
      fill="none"
      stroke="#cdbb7c"
      strokeOpacity=".75"
    />
    <g className="sw-ww-sound" fill="none" stroke="#f3e6a4">
      {soundLines.map((points, index) => (
        <polyline
          key={index}
          points={points}
          vectorEffect="non-scaling-stroke"
          strokeOpacity={1 - Math.abs(index - 3) * 0.22}
        />
      ))}
    </g>
    <g transform="translate(40 29)" data-spark="">
      <path
        className="sw-ww-echo"
        d="M0-18 18 0 0 18-18 0Z"
        fill="none"
        stroke="#f3e6a4"
      />
      <path
        className="sw-ww-node"
        d="M0-18 18 0 0 18-18 0Z"
        stroke="#f3e6a4"
        strokeWidth="1.5"
      />
      <path className="sw-ww-core" d={fourPoint(12, 1.8)} />
    </g>
  </>
);

// Around the crystal from its top point, by turns a point and a notch.
const quartzEdge = [
  [-1, -27, "#ff9f5f"],
  [7, -14, "#ffd76e"],
  [24, -15, "#a6ef8c"],
  [15, -1, "#54d99a"],
  [22, 12, "#6fe3f4"],
  [6, 14, "#3e9fee"],
  [-4, 27, "#6b4fe0"],
  [-12, 13, "#8f5bec"],
  [-23, 12, "#c06bee"],
  [-17, -1, "#e88be6"],
  [-26, -14, "#ff7fa6"],
  [-9, -14, "#ff9d9d"],
] as const;

// A Saint Quartz, which is what a summon costs. Spending it uncovers the
// summoning circle, which lies flat on the floor under a star.
export const Quartz = () => (
  <>
    <defs>
      <linearGradient id="fg-gilt" x2="0" y2="1">
        <stop stopColor="#e6d6a6" />
        <stop offset="1" stopColor="#a88a48" />
      </linearGradient>
      <radialGradient id="fg-light">
        <stop stopColor="#bff0ff" />
        <stop offset=".45" stopColor="#4fc8ff" stopOpacity=".6" />
        <stop offset="1" stopColor="#4fc8ff" stopOpacity="0" />
      </radialGradient>
      <path
        id="fg-face"
        d="M12.3 5.5H211.7L218.5 12.3V45.7L211.7 52.5H12.3L5.5 45.7V12.3Z"
      />
    </defs>
    <path
      d="M10 .7H214L223.3 10V48L214 57.3H10L.7 48V10Z"
      fill="#fff"
      stroke="#4b4a52"
    />
    <path
      d="M10.7 2.4H213.3L221.6 10.7V47.3L213.3 55.6H10.7L2.4 47.3V10.7Z"
      fill="none"
      stroke="url(#fg-gilt)"
      strokeWidth="1.8"
    />
    <use href="#fg-face" fill="#fff" />
    <g className="sw-fg-floor">
      <use href="#fg-face" fill="#1c5aac" />
      <g transform="translate(43 43)">
        <ellipse rx="36" ry="10.5" fill="url(#fg-light)" />
        <path d="M-26-3-34.5 5.5-19 5ZM26-3 34.5 5.5 19 5Z" fill="#e9f8ff" />
        <ellipse
          rx="29"
          ry="7.7"
          fill="#1868bb"
          stroke="#e9f8ff"
          strokeWidth="1.4"
        />
        <ellipse
          className="sw-fg-runes"
          rx="23.5"
          ry="6"
          fill="none"
          stroke="#dff6ff"
          strokeWidth="2"
          pathLength="100"
          strokeDasharray="7 2 3 2 9 2"
        />
        <ellipse
          rx="17.5"
          ry="4.4"
          fill="#3db4ee"
          stroke="#e9fbff"
          strokeWidth=".7"
        />
        <ellipse rx="8" ry="2" fill="#e9fdff" />
        {Array.from({ length: 8 }, (_, index) => {
          const angle = ((index + 0.5) / 4) * Math.PI;
          return (
            <circle
              key={index}
              cx={Math.cos(angle) * 33}
              cy={Math.sin(angle) * 8.6 - 3}
              r="1.5"
              fill="#fff"
            />
          );
        })}
      </g>
    </g>
    <g transform="translate(43 40)">
      <ellipse className="sw-fg-ring" rx="33" ry="8.6" />
    </g>
    <g transform="translate(43 29)" data-spark="">
      <g className="sw-fg-quartz">
        <path
          d={`M${quartzEdge.map(([x, y]) => `${x} ${y}`).join(" ")}Z`}
          stroke="#2c3f86"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {quartzEdge.map(([x, y, fill], index) => {
          const [nextX, nextY] = quartzEdge[(index + 1) % quartzEdge.length];
          return (
            <path
              key={fill}
              d={`M${x} ${y} ${nextX} ${nextY}-1-1Z`}
              fill={fill}
            />
          );
        })}
        <g fill="#fff">
          <path d="M-1-13 10 7-1-1Z" fillOpacity=".8" />
          <path d="M-1-13-12 7-1-1Z" fillOpacity=".5" />
          <path d="M-12 7H10L-1-1Z" fillOpacity=".28" />
        </g>
      </g>
    </g>
    <g transform="translate(43 23)">
      <g className="sw-fg-star">
        <circle r="11" fill="url(#fg-light)" />
        <path
          d="M0-12 1.5-1.5 9 0 1.5 1.5 0 9-1.5 1.5-9 0-1.5-1.5ZM-4.5-4.5 0-1.2 4.5-4.5 1.2 0 4.5 4.5 0 1.2-4.5 4.5-1.2 0Z"
          fill="#fff"
        />
      </g>
    </g>
  </>
);

// The bag. Pulling the zip lets the light out.
export const Bag = () => (
  <>
    <defs>
      <linearGradient id="ak-cloth" x2="0" y2="1">
        <stop stopColor="#34373a" />
        <stop offset="1" stopColor="#0d0e0f" />
      </linearGradient>
      <linearGradient id="ak-light">
        <stop stopColor="#e2761c" />
        <stop offset=".6" stopColor="#ffc93c" />
        <stop offset="1" stopColor="#fffbe6" />
      </linearGradient>
      <pattern id="ak-teeth" width="5" height="4" patternUnits="userSpaceOnUse">
        <path d="M1 0H3.4V4H1Z" fill="#b9bdc0" />
      </pattern>
    </defs>
    <path
      className="sw-ak-handle"
      d="M78 3C82-14 142-14 146 3"
      fill="none"
      strokeWidth="5"
    />
    <path
      d="M4 .75H220L223.25 5V54L220 57.25H4L.75 54V5Z"
      fill="url(#ak-cloth)"
      stroke="#6c7276"
      strokeWidth="1.5"
    />
    {/* A rook, for the squad. */}
    <path
      d="M184 8H190V12H194V8H201V12H205V8H211V19L206 23V31L211 36H184L189 31V23L184 19Z"
      fill="#fff"
      opacity=".14"
    />
    <g className="sw-ak-gap">
      <path d="M12 46.5 30 42.5H196L216 46.5 196 51.5H30Z" fill="#ff9a2c" />
      <path
        d="M14 46.8 32 43.5H196L214 46.8 196 50.5H32Z"
        fill="url(#ak-light)"
      />
    </g>
    <g className="sw-ak-zip">
      <path d="M12 44.5H212V49H12Z" fill="#1b1c1d" />
      <path d="M12 44.8H212V48.8H12Z" fill="url(#ak-teeth)" />
    </g>
    <path
      className="sw-ak-pull"
      data-spark=""
      d="M10 43H18V41.5L30 40V53.5L18 52V50.5H10ZM22 44.5V49H27V44.5Z"
      fill="#f4f4f4"
      stroke="#0d0e0f"
      fillRule="evenodd"
    />
  </>
);

// A halo, resting until its student wakes up.
export const Halo = () => (
  <>
    <defs>
      <clipPath id="ba-paper">
        <path d="M22 1H213Q224 1 222 11L216 47Q214.500 57 204 57H11Q0 57 2 47L8 11Q9.500 1 22 1Z" />
      </clipPath>
    </defs>
    <g clipPath="url(#ba-paper)">
      <path d="M0 0H224V58H0Z" fill="#f8fcfe" />
      <path d="M150 58 186-4 222 58Z" fill="#cbeefd" opacity=".75" />
      <path d="M182 58 210 10 238 58Z" fill="#8edcfb" opacity=".7" />
      <path d="M-8 58 26-2 60 58Z" fill="#e3f5fd" />
      <path className="sw-ba-day" d="M-20 60 36-30 92 60Z" fill="#9be4ff" />
    </g>
    <path
      d="M22 1H213Q224 1 222 11L216 47Q214.500 57 204 57H11Q0 57 2 47L8 11Q9.500 1 22 1Z"
      fill="none"
      stroke="#6fb9dc"
      strokeWidth="1.5"
    />
    <ellipse className="sw-ba-shade" cx="40" cy="45" rx="17" ry="3.5" />
    <g className="sw-ba-halo" data-spark="">
      <g className="sw-ba-float">
        <g transform="rotate(-10) scale(1 .42)" fill="none">
          <circle r="23" strokeWidth="5.5" />
          <circle r="13.5" strokeWidth="3.5" strokeDasharray="15 6.2" />
          <path d="M0-34V-23M0 23V34M-34 0H-23M34 0H23" strokeWidth="5.5" />
        </g>
      </g>
    </g>
  </>
);

// A steel gate. The lock lets go, and light comes through the seam.
export const Gate = () => (
  <>
    <defs>
      <linearGradient id="nk-steel" x2="0" y2="1">
        <stop stopColor="#44474d" />
        <stop offset="1" stopColor="#1a1b1d" />
      </linearGradient>
      <linearGradient id="nk-light">
        <stop stopColor="#0b6fb4" />
        <stop offset=".5" stopColor="#e8f8ff" />
        <stop offset="1" stopColor="#0b6fb4" />
      </linearGradient>
      <clipPath id="nk-frame">
        <path d="M18 8H68V42L60 50H10V16Z" />
      </clipPath>
      <pattern
        id="nk-hazard"
        width="10"
        height="10"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <path d="M0 0H10V10H0Z" fill="#17181a" />
        <path d="M0 0H5V10H0Z" fill="#f2cb05" />
      </pattern>
    </defs>
    <path
      d="M14 1H223V44L210 57H1V14Z"
      fill="#232427"
      stroke="#7d8087"
      strokeWidth="1.5"
    />
    <path d="M180 51H207L212 46H185Z" fill="url(#nk-hazard)" />
    <g clipPath="url(#nk-frame)">
      <path d="M8 6H70V52H8Z" fill="url(#nk-light)" />
      <path
        className="sw-nk-door"
        d="M-20 6H36L42 14 36 22 42 29 36 36 42 44 36 52H-20Z"
        fill="url(#nk-steel)"
        stroke="#8a8d94"
      />
      <path
        className="sw-nk-door"
        d="M98 6H36L42 14 36 22 42 29 36 36 42 44 36 52H98Z"
        fill="url(#nk-steel)"
        stroke="#8a8d94"
      />
    </g>
    <path d="M18 8H68V42L60 50H10V16Z" fill="none" stroke="#7d8087" />
    <g className="sw-nk-lock" data-spark="">
      <path d="M0-14 12.100-7V7L0 14-12.100 7V-7Z" fill="#17181a" />
      <path
        className="sw-nk-ring"
        d="M0-14 12.100-7V7L0 14-12.100 7V-7Z"
        fill="none"
        strokeWidth="2.5"
      />
      <path className="sw-nk-lamp" d="M0-6 5.200-3V3L0 6-5.200 3V-3Z" />
    </g>
    <g className="sw-nk-arrows" fill="none" strokeWidth="3">
      <path d="M182 13 189 20 182 27" />
      <path d="M192 13 199 20 192 27" />
      <path d="M202 13 209 20 202 27" />
    </g>
  </>
);
