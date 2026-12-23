// The timeline at the top of the page. Every commit sits at its real time, and
// scrolling flies a camera along them. Times are in days throughout.
const scene = document.querySelector(".scene");
const stage = scene.querySelector(".stage");
const plot = scene.querySelector(".plot");
const axis = scene.querySelector(".axis");
const bars = [...scene.querySelectorAll(".commits a")];
const spans = [...scene.querySelectorAll(".spans a")];
const counts = [...scene.querySelectorAll(".counts span")];
const stops = [...scene.querySelectorAll(".stops button")];
const opening = scene.querySelector(".opening");
const closing = scene.querySelector(".closing");
const clock = scene.querySelector(".clock");
const [yearText, dayText] = clock.children;
const readout = scene.querySelector(".readout");
const [subject, details, milestone] = readout.children;

const hour = 1 / 24;
const commits = bars.map((bar) => ({
  bar,
  time: Number(bar.dataset.time),
  milestone:
    bar.dataset.milestone && document.getElementById(bar.dataset.milestone),
}));
const times = commits.map(({ time }) => time);
const begin = times[0];
const end = times[times.length - 1];
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (low, high, value) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

// Work came in bursts. A long silence separates them.
const silence = 45;
const bursts = [];
times.forEach((time, i) => {
  if (!i || time - times[i - 1] > silence) bursts.push([]);
  bursts.at(-1).push(i);
});

// --- The camera -----------------------------------------------------------

// Pans and zooms together, pulling back for long trips, so the picture always
// seems to move at one speed. From "Smooth and efficient zooming and panning"
// by van Wijk and Nuij (2003).
function flight([from, width], [to, nextWidth]) {
  const bend = 1.3;
  const distance = to - from;
  if (Math.abs(distance) < 1e-6)
    return (t) => [from, width * (nextWidth / width) ** t];
  const square = bend ** 4 * distance ** 2;
  const angle = (w, sign) => {
    const b =
      (nextWidth ** 2 - width ** 2 + sign * square) /
      (2 * w * bend ** 2 * Math.abs(distance));
    return -Math.asinh(b);
  };
  const [a0, a1] = [angle(width, 1), angle(nextWidth, -1)];
  return (t) => {
    const a = mix(a0, a1, t);
    const moved =
      (width / (bend ** 2 * Math.abs(distance))) *
      (Math.cosh(a0) * Math.tanh(a) - Math.sinh(a0));
    return [from + moved * distance, (width * Math.cosh(a0)) / Math.cosh(a)];
  };
}

// Moves from commit to commit, closer in where they are dense.
function tour(burst) {
  const near = burst.map((_, i) => {
    const window =
      times[burst[Math.min(i + 3, burst.length - 1)]] -
      times[burst[Math.max(i - 3, 0)]];
    return Math.log(clamp(window * 2.2, 14 * hour, 16));
  });
  // Even out the zoom, so it breathes instead of twitching.
  const widths = near.map((_, i) => {
    let [sum, weight] = [0, 0];
    near.forEach((value, j) => {
      const w = Math.exp(-((i - j) ** 2) / 12);
      sum += value * w;
      weight += w;
    });
    return Math.exp(sum / weight);
  });
  // Each commit takes some scrolling, and so does the time between them.
  const marks = [0];
  for (let i = 1; i < burst.length; i++) {
    const wait = times[burst[i]] - times[burst[i - 1]];
    marks.push(marks[i - 1] + 1 + (2.5 * wait) / widths[i]);
  }
  const total = marks.at(-1);
  return {
    first: [times[burst[0]], widths[0]],
    last: [times[burst.at(-1)], widths.at(-1)],
    length: clamp(total * 0.035, 0.6, 2.4),
    at: (t) => {
      const mark = t * total;
      const i = clamp(
        marks.findIndex((m) => m >= mark),
        1,
        burst.length - 1,
      );
      const part = (mark - marks[i - 1]) / (marks[i] - marks[i - 1]);
      return [
        mix(times[burst[i - 1]], times[burst[i]], part),
        widths[i - 1] * (widths[i] / widths[i - 1]) ** part,
      ];
    },
  };
}

const everything = [(begin + end) / 2, (end - begin) * 1.2];
// Lone commits are passed on the way to the next burst.
const tours = bursts.filter((burst) => burst.length > 1).map(tour);
const segments = [];
let length = 0;
function add(size, at) {
  segments.push({ from: length, size, at });
  length += size;
}
const eased = (path) => (t) => path(smooth(0, 1, t));
tours.forEach((next, i) => {
  const previous = tours[i - 1];
  add(
    previous ? 1.1 : 0.9,
    eased(flight(previous?.last ?? everything, next.first)),
  );
  next.from = length;
  add(next.length, next.at);
});
const pullBack = length;
add(0.9, eased(flight(tours.at(-1).last, everything)));

function camera(position) {
  const segment =
    segments.findLast(({ from }) => from <= position) ?? segments[0];
  return segment.at(clamp((position - segment.from) / segment.size, 0, 1));
}

// Where along the way the camera is centred on a time.
function positionOf(time) {
  let [low, high] = [tours[0].from, pullBack];
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (camera(middle)[0] < time) low = middle;
    else high = middle;
  }
  return high;
}

// --- Drawing --------------------------------------------------------------

const date = (time) => new Date(time * 864e5);
const text = (time, options) =>
  date(time).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
const at = (time) => date(time).toISOString().slice(11, 16);

// Finer steps fade in as they get room. Each skips what the one before labels.
const levels = [
  {
    size: 365.25,
    room: [36, 60],
    next: (d) => Date.UTC(d.getUTCFullYear() + 1, 0),
    start: (d) => Date.UTC(d.getUTCFullYear(), 0),
    label: (time) => text(time, { year: "numeric" }),
    skip: () => false,
  },
  {
    size: 30.4,
    room: [46, 84],
    next: (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1),
    start: (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth()),
    label: (time) => text(time, { month: "short" }),
    skip: (d) => d.getUTCMonth() === 0,
  },
  {
    size: 1,
    room: [62, 104],
    next: (d) => d.getTime() + 864e5,
    start: (d) => Math.floor(d.getTime() / 864e5) * 864e5,
    label: (time) => text(time, { day: "numeric", month: "short" }),
    skip: (d) => d.getUTCDate() === 1,
  },
  {
    size: 0.25,
    room: [64, 110],
    next: (d) => d.getTime() + 216e5,
    start: (d) => Math.floor(d.getTime() / 216e5) * 216e5,
    label: at,
    skip: (d) => d.getUTCHours() === 0,
  },
];
const ticks = new Map();

function drawAxis(left, width, scale, size) {
  const used = new Set();
  levels.forEach((level, depth) => {
    const opacity = smooth(...level.room, level.size * scale);
    if (!opacity) return;
    const last = (left + width) * 864e5;
    // Start one step early, so labels slide off the edge.
    let ms = level.start(date(left));
    for (; ms < last; ms = level.next(new Date(ms))) {
      if (level.skip(new Date(ms))) continue;
      const key = `${depth}:${ms}`;
      let tick = ticks.get(key);
      if (!tick) {
        tick = document.createElement("span");
        tick.textContent = level.label(ms / 864e5);
        tick.className = `level-${depth}`;
        axis.append(tick);
        ticks.set(key, tick);
      }
      const x = (ms / 864e5 - left) * scale;
      if (x > size + 60) continue;
      used.add(key);
      tick.style.transform = `translateX(${x.toFixed(1)}px)`;
      tick.style.opacity = opacity.toFixed(2);
    }
  });
  for (const [key, tick] of ticks) {
    if (used.has(key)) continue;
    tick.remove();
    ticks.delete(key);
  }
}

function elapsed(days) {
  const months = Math.floor(days / 30.44);
  const unit = (n, name) => n && `${n} ${name}${n > 1 ? "s" : ""}`;
  return [unit(Math.floor(months / 12), "year"), unit(months % 12, "month")]
    .filter(Boolean)
    .join(", ");
}

let chosen; // The commit under the pointer or with focus.
let shown;
function describe(time, moving) {
  let index = chosen;
  if (index === undefined) {
    // Count a commit once the line touches its bar.
    index = Math.max(
      times.findLastIndex((t) => t <= time + 6 / view.scale),
      0,
    );
    const quiet = time - times[index];
    if (moving && quiet > 31) {
      if (shown !== undefined) bars[shown].classList.remove("current");
      shown = undefined;
      readout.dataset.quiet = "";
      subject.removeAttribute("href");
      subject.textContent = "No commits";
      details.textContent = `${elapsed(quiet)} and counting`;
      milestone.hidden = true;
      return;
    }
  }
  if (index === shown) return;
  if (shown !== undefined) bars[shown].classList.remove("current");
  shown = index;
  const { bar, milestone: story, time: when } = commits[index];
  bar.classList.add("current");
  delete readout.dataset.quiet;
  subject.href = bar.href;
  subject.textContent = bar.dataset.subject;
  details.textContent = `${text(when, { day: "numeric", month: "short", year: "numeric" })}, ${at(when)}. Commit ${index + 1} of ${bars.length}, ${Number(bar.dataset.lines).toLocaleString("en-US")} lines changed.`;
  milestone.hidden = !story;
  if (story) {
    milestone.href = `#${story.id}`;
    milestone.textContent = `Read about it: ${story.querySelector("h3").textContent}`;
  }
}

let size = 0;
let zoom = 1;
let view = { left: 0, scale: 1 };
function draw(position) {
  const [centre, rawWidth] = camera(position);
  // Narrow screens see less time, not smaller marks. The ends show it all.
  const whole = smooth((end - begin) * 0.25, end - begin, rawWidth);
  const width = rawWidth * mix(zoom, 1, whole);
  const scale = size / width;
  const left = centre - width / 2;
  view = { left, scale };

  const thickness = clamp(scale * 0.12, 2, 9);
  for (const { bar, time } of commits) {
    const x = (time - left) * scale;
    // Bars out of view wait at the edges. Hiding them would stop them taking focus.
    const near = clamp(x, -40, size + 40) - thickness / 2;
    bar.style.transform = `translateX(${near.toFixed(1)}px) scale(${thickness}, var(--size))`;
  }
  spans.forEach((span) => {
    const from = (Number(span.dataset.from) - left) * scale;
    const to = (Number(span.dataset.to) - left) * scale;
    const x = clamp(from, 0, size);
    const room = Math.min(to, size) - x;
    span.style.opacity =
      (1 - whole) *
      smooth(Number(span.dataset.room), Number(span.dataset.room) + 50, room);
    span.style.visibility = Number(span.style.opacity) ? "" : "hidden";
    span.style.transform = `translateX(${x.toFixed(1)}px)`;
    span.style.width = `${Math.max(room, 0).toFixed(1)}px`;
  });
  counts.forEach((count) => {
    const x = (Number(count.dataset.time) - left) * scale;
    count.style.transform = `translateX(${x.toFixed(1)}px) translateX(-50%)`;
    count.style.opacity = whole;
  });
  drawAxis(left, width, scale, size);

  // The title hands over to the clock, and the clock to the closing line.
  const intro = 1 - smooth(0.12, 0.45, position);
  const outro = smooth(pullBack + 0.45, pullBack + 0.8, position);
  const travel =
    smooth(0.4, 0.75, position) *
    (1 - smooth(pullBack + 0.1, pullBack + 0.4, position));
  for (const [element, opacity] of [
    [opening, intro],
    [closing, outro],
    [clock, travel],
    [readout, travel],
  ]) {
    element.style.opacity = opacity;
    element.style.visibility = opacity ? "" : "hidden";
  }
  plot.style.setProperty("--needle", travel);

  yearText.textContent = text(centre, { year: "numeric" });
  dayText.textContent =
    width > 70
      ? text(centre, { month: "long" })
      : text(centre, { day: "numeric", month: "long" }) +
        (width < 2.5 ? `, ${at(centre)}` : "");
  describe(centre, true);

  const stop =
    position < 0.5 || position > pullBack + 0.5
      ? 0
      : 1 + tours.findLastIndex(({ from }) => position >= from - 0.4);
  stops.forEach((button, i) => button.setAttribute("aria-pressed", i === stop));
}

// --- Moving ---------------------------------------------------------------

const calm = matchMedia("(prefers-reduced-motion: reduce)");
let still = false; // Without scrolling, the buttons cut between views.
let position = 0;
let target = 0;
let frame = 0;
let before = 0;

const screen = () => stage.offsetHeight;
const top = () => scene.getBoundingClientRect().top + scrollY;

function step(now) {
  const passed = Math.min(now - before, 50);
  before = now;
  // Follow the scroll with a little weight, which evens out mouse wheels.
  position += (target - position) * (1 - Math.exp(-passed / 90));
  const settled = Math.abs(target - position) < 0.0004;
  if (settled) position = target;
  draw(position);
  frame = settled ? 0 : requestAnimationFrame(step);
}
function follow() {
  if (still) return;
  const next = clamp((scrollY - top()) / screen(), 0, length);
  if (next === target && !frame) return;
  target = next;
  if (frame) return;
  before = performance.now() - 16;
  frame = requestAnimationFrame(step);
}
function travelTo(next, behavior = "instant") {
  if (still) {
    position = target = next;
    draw(position);
  } else scrollTo({ top: top() + next * screen(), behavior });
}

function layout() {
  // A very short window has no room to pin anything.
  still = calm.matches || innerHeight < 480;
  scene.classList.toggle("still", still);
  opening.querySelector(".key span").textContent = still
    ? "Use the buttons to move between them."
    : "Scroll to travel through them.";
  scene.style.setProperty("--length", still ? 0 : length);
  size = plot.clientWidth;
  zoom = clamp(size / 1200, 0.42, 1.25);
  spans.forEach((span) => {
    span.dataset.room = span.firstElementChild.offsetWidth + 24;
  });
  if (!still)
    position = target = clamp((scrollY - top()) / screen(), 0, length);
  draw(position);
}

scene.classList.add("ready");
addEventListener("scroll", follow, { passive: true });
new ResizeObserver(layout).observe(plot);
calm.addEventListener("change", layout);
void document.fonts?.ready.then(layout);

stops.forEach((button, i) =>
  button.addEventListener("click", () =>
    travelTo(i ? tours[i - 1].from : 0, "smooth"),
  ),
);

// Point at a bar to read it. A click opens it, but a tap only selects it, since
// fingers can't preview first.
function nearest(event) {
  const x = event.clientX - plot.getBoundingClientRect().left;
  let [best, gap] = [undefined, 22];
  times.forEach((time, i) => {
    const away = Math.abs((time - view.left) * view.scale - x);
    if (away <= gap) [best, gap] = [i, away];
  });
  return best;
}
const travelling = () => position > 0.6 && position < pullBack + 0.2;
function choose(index) {
  chosen = index;
  plot.classList.toggle("aiming", index !== undefined);
  describe(camera(position)[0], true);
}
plot.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse" && travelling()) choose(nearest(event));
});
plot.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse") choose(undefined);
});
let pointer;
plot.addEventListener("pointerdown", (event) => {
  pointer = event.pointerType;
});
plot.addEventListener("click", (event) => {
  // Let modified and keyboard clicks on the link itself do their usual thing.
  if (event.detail === 0 || event.target.closest(".spans a")) return;
  event.preventDefault();
  const index = nearest(event);
  if (index === undefined) return;
  if (pointer === "mouse" && travelling())
    open(bars[index].href, "_blank", "noopener");
  else travelTo(positionOf(times[index]), "smooth");
});
addEventListener(
  "scroll",
  () =>
    chosen !== undefined &&
    !bars.includes(document.activeElement) &&
    choose(undefined),
  { passive: true },
);

// One Tab stop for all the commits. Arrow keys walk along them.
let active = 0;
bars.forEach((bar, i) => {
  bar.tabIndex = i ? -1 : 0;
  bar.addEventListener("focus", () => {
    if (!bar.matches(":focus-visible")) return;
    bars[active].tabIndex = -1;
    active = i;
    bar.tabIndex = 0;
    chosen = i;
    travelTo(positionOf(times[i]));
    describe(times[i], true);
  });
  bar.addEventListener("blur", () => choose(undefined));
});
scene.querySelector(".commits").addEventListener("keydown", (event) => {
  const next = {
    ArrowRight: active + 1,
    ArrowLeft: active - 1,
    Home: 0,
    End: bars.length - 1,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  bars[clamp(next, 0, bars.length - 1)].focus({ preventScroll: true });
});
