// Builds index.html from milestones.ts and Git. Run it with `pnpm history`.
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  chapters,
  lanes,
  versions,
  wishes,
  type Chapter,
  type Milestone,
  type Shot,
} from "./milestones.ts";

const here = import.meta.dirname;
const repo = "https://github.com/doodlehead/Tierlist";

const git = (...args: string[]) =>
  execFileSync("git", args, {
    cwd: join(here, "../.."),
    encoding: "utf8",
    maxBuffer: 1e9,
  });

// Lines changed by each commit, without lockfiles and generated files.
const changed = new Map<string, number>();
for (const entry of git(
  "log",
  "--no-merges",
  "--numstat",
  "--no-renames",
  "--format=@%H",
).split("@")) {
  const [hash, ...files] = entry.trim().split("\n");
  let lines = 0;
  for (const file of files) {
    const [added, removed, path] = file.split("\t");
    // Git prints a dash for images.
    if (!path || added === "-" || /lock|history\/index\.html$/.test(path))
      continue;
    lines += Number(added) + Number(removed);
  }
  changed.set(hash, lines);
}

// Every commit, oldest first. Merges only repeat what they bring in.
const history = git(
  "log",
  "--reverse",
  "--no-merges",
  "--format=%H|%ad|%s",
  "--date=format:%Y-%m-%d %H:%M:%S",
)
  .trim()
  .split("\n")
  .map((line, index) => {
    const [hash, stamp, ...subject] = line.split("|");
    return {
      hash,
      date: stamp.slice(0, 10),
      // The author's own clock, in days since 1970.
      time: Date.parse(stamp.replace(" ", "T") + "Z") / 864e5,
      subject: subject.join("|"),
      index,
    };
  });

function commit(short: string) {
  const found = history.find(({ hash }) => hash.startsWith(short));
  if (!found) throw new Error(`No commit ${short} on this branch.`);
  return found;
}

const esc = (text: string) =>
  text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
const longDate = (date: string) =>
  format(date, { day: "numeric", month: "long", year: "numeric" });

// Such as "15–18 May" or "22 Mar 2025 to 10 Feb 2026".
function dateRange(commits: string[], showYear: boolean) {
  const dates = commits.map((c) => commit(c).date).sort();
  const [from, to] = [dates[0], dates[dates.length - 1]];
  const day = (date: string, year: boolean) =>
    format(date, {
      day: "numeric",
      month: "short",
      year: year ? "numeric" : undefined,
    });
  if (from === to) return day(from, showYear);
  if (from.slice(0, 7) === to.slice(0, 7))
    return `${format(from, { day: "numeric" })}–${day(to, showYear)}`;
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${day(from, showYear && !sameYear)} to ${day(to, showYear)}`;
}

const commitsOf = (milestones: Milestone[]) =>
  milestones.flatMap((m) => m.commits);
const last = (commits: string[]) =>
  commits.map(commit).reduce((a, b) => (b.index > a.index ? b : a));
const first = (commits: string[]) =>
  commits.map(commit).reduce((a, b) => (b.index < a.index ? b : a));

function linesOfCode(hash: string) {
  const files = git(
    "ls-tree",
    "-r",
    "--name-only",
    hash,
    "--",
    "src",
    "server",
    "api",
  )
    .split("\n")
    .filter((file) => /\.(tsx?|jsx?|s?css)$/.test(file));
  return (
    git("show", ...files.map((file) => `${hash}:${file}`)).split("\n").length -
    1
  );
}

const commitLink = (short: string, text = short) =>
  `<a href="${repo}/commit/${commit(short).hash}">${esc(text)}</a>`;

function image({ file, alt }: Shot, lazy = true) {
  if (!existsSync(join(here, "shots", `${file}.webp`)))
    throw new Error(`Missing shots/${file}.webp`);
  return `<img src="shots/${file}.webp" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""}>`;
}

const zoomable = (shot: Shot) =>
  `<button type="button" class="zoom" aria-label="Enlarge: ${esc(shot.alt)}">${image(shot)}</button>`;

const milestone = (m: Milestone, showYear: boolean) => `
    <li id="${m.id}">
      <p class="date">${dateRange(m.commits, showYear)}</p>
      <div>
        <h3>${esc(m.title)}</h3>
        <p>${esc(m.text)}</p>
      </div>
      ${m.shot ? zoomable(m.shot) : ""}
    </li>`;

// Every commit behind a chapter, folded away until someone wants to trace it.
function sources({ milestones, also = [] }: Chapter) {
  const commits = [...new Set([...commitsOf(milestones), ...also])]
    .map(commit)
    .sort((a, b) => a.index - b.index);
  const prs = milestones.flatMap((m) => m.prs ?? []);
  return `
    <details>
      <summary>${commits.length} commits behind this chapter</summary>
      <ul>${commits
        .map(
          ({ hash, date, subject }) =>
            `<li><span>${format(date, { day: "numeric", month: "short" })}</span>${commitLink(hash, subject)}</li>`,
        )
        .join("")}</ul>
      ${prs.length ? `<p>Pull requests: ${prs.map((n) => `<a href="${repo}/pull/${n}">${n}</a>`).join(", ")}</p>` : ""}
    </details>`;
}

// A quiet stretch before a chapter, such as the years between 2020 and 2025.
function gap(index: number) {
  const start = first(commitsOf(chapters[index].milestones));
  if (start.index === 0) return "";
  const before = history[start.index - 1];
  const days = (Date.parse(start.date) - Date.parse(before.date)) / 864e5;
  if (days < 45) return "";
  const months = Math.round(days / 30.44);
  const [years, rest] = [Math.floor(months / 12), months % 12];
  const count = (n: number, unit: string) =>
    n ? `${n} ${unit}${n > 1 ? "s" : ""}` : "";
  const length = [count(years, "year"), count(rest, "month")]
    .filter(Boolean)
    .join(", ");
  return `<p class="gap"><strong>${length}</strong> without a commit</p>`;
}

const year = (c: Chapter) => first(commitsOf(c.milestones)).date.slice(0, 4);

const flip = `
  <fieldset>
    <legend class="hidden">Version</legend>
    ${versions
      .map(
        (v, i) => `
    <label><input type="radio" name="version" id="version-${i}"${i ? "" : " checked"}><span>${esc(v.name)}<small>${format(commit(v.commit).date, { month: "short", year: "numeric" })}</small></span></label>`,
      )
      .join("")}
  </fieldset>
  <div class="frames">${versions
    .map(
      (v, i) => `
    <figure class="frame"${i ? " hidden" : ""}>
      ${image({ file: v.file, alt: `The same ranking in the version from ${longDate(commit(v.commit).date)}.` }, false)}
      <figcaption><strong>${esc(v.name)}, ${longDate(commit(v.commit).date)}.</strong> ${esc(v.text)}</figcaption>
    </figure>`,
    )
    .join("")}
  </div>`;

const story = chapters
  .map((c, i) => {
    const commits = commitsOf(c.milestones);
    // Dates only need a year when the chapter runs into another one.
    const showYear = last(commits).date.slice(0, 4) !== year(c);
    return `
  ${gap(i)}
  <section class="chapter" id="${c.id}" aria-labelledby="${c.id}-title">
    <h2 id="${c.id}-title">${esc(c.title)}</h2>
    <p class="intro"><strong>${esc(c.label)} ${year(c)}.</strong> ${esc(c.text)}</p>
    <figure class="lead">
      ${zoomable(c.lead)}
      <figcaption>${esc(c.lead.caption)}</figcaption>
    </figure>
    <ol>${c.milestones.map((m) => milestone(m, showYear)).join("")}</ol>
    ${sources(c)}
  </section>`;
  })
  .join("");

const sizes = chapters.map((c) =>
  linesOfCode(last(commitsOf(c.milestones)).hash),
);
const biggest = Math.max(...sizes);
const years = [...new Set(chapters.map(year))];
const technology = `
  <table>
    <thead>
      <tr><td></td>${years
        .map((y) => {
          const count = chapters.filter((c) => year(c) === y).length;
          return `<th scope="colgroup" colspan="${count}">${y}</th>`;
        })
        .join("")}</tr>
      <tr><td></td>${chapters.map((c) => `<th scope="col">${esc(c.label)}</th>`).join("")}</tr>
    </thead>
    <tbody>
      <tr class="sizes"><th scope="row">Lines of code</th>${sizes
        .map(
          (size) =>
            `<td><span class="bar" style="height:${Math.round((size / biggest) * 96)}px"></span><b>${size.toLocaleString("en-US")}</b></td>`,
        )
        .join("")}</tr>
      ${lanes
        .map(({ name, spans }) => {
          let column = 0;
          const cells = spans.map(([label, from, to]) => {
            const end = to ?? chapters.length - 1;
            const empty = "<td></td>".repeat(from - column);
            column = end + 1;
            return `${empty}<td colspan="${end - from + 1}"><span class="span${to === undefined ? " current" : ""}">${esc(label)}</span></td>`;
          });
          return `<tr><th scope="row">${esc(name)}</th>${cells.join("")}${"<td></td>".repeat(chapters.length - column)}</tr>`;
        })
        .join("")}
    </tbody>
  </table>`;

const granted = wishes.filter((w) => w.commit).length;
const wishlist = wishes
  .map((w) =>
    w.commit
      ? `<li class="done"><q>${esc(w.text)}</q><span>${commitLink(w.commit, w.how)}, ${longDate(commit(w.commit).date)}</span></li>`
      : `<li><q>${esc(w.text)}</q><span>Still open</span></li>`,
  )
  .join("");

const contents = [
  ["versions", "Six versions", ""],
  ...chapters.map((c) => [c.id, c.title, `${c.label} ${year(c)}`]),
  ["technology", "What it ran on", ""],
  ["wishes", "The 2020 wish list", ""],
]
  .map(
    ([id, title, when]) =>
      `<li><a href="#${id}">${esc(title)}${when ? `<small>${esc(when)}</small>` : ""}</a></li>`,
  )
  .join("");

const all = chapters.flatMap((c) => c.milestones);
const newest = last(commitsOf(all));

// The timeline. timeline.js moves the parts, and works out the rest from them.
const largest = Math.log(Math.max(...changed.values()) + 1);
const storyOf = new Map(
  all.flatMap((m) => m.commits.map((c) => [commit(c).hash, m.id])),
);
const bars = history
  .map(({ hash, time, subject, date }) => {
    const lines = changed.get(hash) ?? 0;
    const story = storyOf.get(hash);
    // Log scale, or the first commit would flatten all the others.
    const size = Math.max(Math.log(lines + 1) / largest, 0.06).toFixed(3);
    return `<li><a href="${repo}/commit/${hash}"${story ? ` class="story" data-milestone="${story}"` : ""} data-time="${time.toFixed(5)}" data-lines="${lines}" data-subject="${esc(subject)}" aria-label="${longDate(date)}: ${esc(subject)}" style="--size:${size}"></a></li>`;
  })
  .join("\n");

const starts = chapters.map((c) => first(commitsOf(c.milestones)).time);
const spans = chapters
  .map((c, i) => {
    const to = Math.min(
      last(commitsOf(c.milestones)).time,
      starts[i + 1] ?? Infinity,
    );
    return `<a href="#${c.id}" tabindex="-1" data-from="${starts[i]}" data-to="${to}"><span>${esc(c.title)}</span></a>`;
  })
  .join("");

// Bursts of work with a long silence before each. timeline.js splits them the
// same way.
const bursts: (typeof history)[] = [];
for (const entry of history) {
  const previous = history[entry.index - 1];
  if (!previous || entry.time - previous.time > 45) bursts.push([]);
  bursts[bursts.length - 1].push(entry);
}
const counts = bursts
  .map(
    (b) =>
      `<span data-time="${(b[0].time + b[b.length - 1].time) / 2}">${b.length}</span>`,
  )
  .join("");
const latest = bursts[bursts.length - 1];
const stops = ["Everything"]
  .concat(
    bursts
      .filter((b) => b.length > 1)
      .map((b) => format(b[0].date, { month: "short", year: "numeric" })),
  )
  .map((name) => `<button type="button">${name}</button>`)
  .join("");

const html = `<!DOCTYPE html>
<!-- Built by build.ts from milestones.ts. Edit those, then run pnpm history. -->
<html lang="en">
<head>
<meta charset="utf-8">
<title>Tierlist Maker milestones</title>
<meta name="claude:search" content="An illustrated project history of Tierlist Maker, a web app for ranking characters and anything else in tiers. It opens with a dark teal timeline of every commit on a true time scale, which zooms and travels as you scroll. One ranking can then be flipped through six versions of the app, and six chapters tell the story in short dated entries with screenshots and links to commits. Also a changelog or timeline. Cream paper, teal ink and mint.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400..800&family=Fraunces:wght@700&display=swap">
<link rel="stylesheet" href="page.css">
</head>
<body>
<header class="scene">
  <div class="stage">
    <div class="words">
      <div class="opening">
        <h1>How Tierlist Maker got here</h1>
        <p>It began in May 2020 as a way to rank anime characters. After two long breaks it was rebuilt in December 2026, and it can now rank anything.</p>
        <p class="key">Every bar is a commit at the time it was made. Taller bars changed more lines, and bright ones are in the story below. <span>Scroll to travel through them.</span></p>
      </div>
      <p class="clock" aria-hidden="true"><span></span><span></span></p>
      <p class="readout"><a></a><span></span><a></a></p>
      <p class="closing">${latest.length} of ${history.length} commits have come since ${longDate(latest[0].date)}.</p>
    </div>
    <div class="plot">
      <div class="counts" aria-hidden="true">${counts}</div>
      <ol class="commits" aria-label="Every commit. Use the arrow keys to move between them.">
${bars}
      </ol>
      <div class="axis" aria-hidden="true"></div>
      <div class="spans" aria-hidden="true">${spans}</div>
    </div>
    <div class="controls">
      <div class="stops" role="group" aria-label="Jump to">${stops}</div>
      <a href="#versions">Skip to the story</a>
    </div>
  </div>
</header>
<nav aria-label="On this page"><ol>${contents}</ol></nav>
<main>
  <section id="versions" aria-labelledby="versions-title">
    <h2 id="versions-title">The same ranking in six versions</h2>
    ${flip}
  </section>

  ${story}

  <section id="technology" aria-labelledby="technology-title">
    <h2 id="technology-title">What it ran on</h2>
    <p class="intro">Each column shows how a chapter ended. Mint is still in use.</p>
    <div class="scroll" tabindex="0" role="region" aria-labelledby="technology-title">${technology}</div>
  </section>

  <section id="wishes" aria-labelledby="wishes-title">
    <h2 id="wishes-title">The 2020 wish list</h2>
    <p class="intro">The last README of 2020 ended with things to do one day. ${granted} of these ${wishes.length} are done, all in December 2026.</p>
    <ul>${wishlist}</ul>
  </section>
</main>
<footer>
  <p>Up to date with <a href="${repo}/commits/master">the commits</a> of ${longDate(newest.date)}. Merges are left out of the timeline. Screenshots come from real builds with sample rankings. Data sources that no longer answer were replaced with stand-ins. Versions from March 2025 on open one save, stored exactly as the June 2020 app wrote it.</p>
</footer>
<dialog id="viewer" aria-label="Screenshot"><button type="button" id="close">Close</button><img alt=""></dialog>
<script src="page.js"></script>
<script type="module" src="timeline.js"></script>
</body>
</html>
`;
writeFileSync(join(here, "index.html"), html);
console.log(`Built docs/history/index.html with ${all.length} milestones.`);

// Help decide whether the page needs a new milestone.
const known = new Set(
  [...commitsOf(all), ...chapters.flatMap((c) => c.also ?? [])].map(
    (hash) => commit(hash).hash,
  ),
);
const fresh = history
  .slice(newest.index + 1)
  .filter(({ hash }) => !known.has(hash));
if (fresh.length) {
  console.log(`\nCommits since the latest milestone:`);
  for (const { hash, date, subject } of fresh)
    console.log(`  ${hash.slice(0, 7)} ${date} ${subject}`);
} else console.log("No commits since the latest milestone.");
