import { mkdir, readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const assets = new URL("assets/profile/", root);
const json = async (path) =>
  JSON.parse(await readFile(new URL(path, root), "utf8"));
const activity = await json("data/github.json");
const { leetcode } = await json("stats.json");
const experience = await json("data/experience.json");
const profile = await json("data/profile.json");
const year = Number(activity.asOf.slice(0, 4));
const ink = "#101010",
  paper = "#f6f3ed";
const palette = ["#d6ff3e", "#ff50ad", "#cab4ff", "#ff7025", "#353bfa"];
const [lime, pink, lilac, orange, blue] = palette;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c],
  );
const box = (x, y, w, h, r, color) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
function type(x, y, value, size, color = ink, opts = "") {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" ${opts}>${esc(value)}</text>`;
}
const label = (x, y, value, color = ink, size = 18) =>
  type(x, y, value, size, color, 'class="mono"');
const big = (x, y, value, size, color = ink) =>
  type(x, y, value, size, color, 'class="big"');
const end = (x, y, value, size, color = paper) =>
  type(x, y, value, size, color, 'text-anchor="end" font-weight="bold"');
const spark = (x, y, s, color) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0-20Q2-2 20 0Q2 2 0 20Q-2 2-20 0Q-2-2 0-20" fill="${color}"/>`;
const markup = [];
await mkdir(assets, { recursive: true });
async function card(name, width, height, title, art, url, display = "100%") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title">
<title id="title">${esc(title)}</title>
<style>text{font-family:Arial,Helvetica,sans-serif}.big{font-family:"Arial Black",Arial,sans-serif;font-weight:900;letter-spacing:-.055em}.mono{font-family:"DejaVu Sans Mono",monospace;font-weight:700;letter-spacing:.055em}</style>
${art}
</svg>\n`;
  await writeFile(new URL(name + ".svg", assets), svg);
  const img = `<img src="./assets/profile/${name}.svg" width="${display}" alt="${esc(title)}">`;
  return url ? `<a href="${esc(url)}">${img}</a>` : img;
}

const monthly = Array(12).fill(0),
  weekdays = Array(7).fill(0);
let total = 0,
  current = 0,
  longest = 0;
for (const [i, count] of activity.days.entries()) {
  const date = new Date(Date.UTC(year, 0, 1 + i));
  monthly[date.getUTCMonth()] += count;
  weekdays[date.getUTCDay()] += count;
  total += count;
  current = count ? current + 1 : 0;
  longest = Math.max(longest, current);
}
function best(names, counts) {
  return total ? names.split(" ")[counts.indexOf(Math.max(...counts))] : "—";
}
const month = best("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec", monthly);
const day = best("Sun Mon Tue Wed Thu Fri Sat", weekdays);
const monthlyBars = monthly
  .map((n, i) => {
    const h = Math.max(4, Math.round((54 * n) / Math.max(1, ...monthly)));
    return box(
      47 + i * 33,
      376 - h,
      25,
      h,
      3,
      n && n === Math.max(...monthly) ? ink : "#91ad2c",
    );
  })
  .join("");
const streakMarks = Array.from({ length: 7 }, (_, i) =>
  box(498 + i * 37, 353, 29, 23, 7, i < longest ? ink : "#bb3680"),
).join("");
const mini = (x, w, color, title, value, fg) =>
  box(x, 412, w, 158, 28, color) +
  label(x + 23, 452, title, fg) +
  big(x + 21, 546, value, 74, fg);

const sorted = Object.entries(activity.languages).sort(
  (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
);
const langs =
  sorted.length > 5
    ? [
        ...sorted.slice(0, 4),
        ["Other", sorted.slice(4).reduce((s, l) => s + l[1], 0)],
      ]
    : sorted;
const repoCount = langs.reduce((sum, [, n]) => sum + n, 0);
let offset = 0;
const segments = langs
  .map(([, n], i) => {
    const x = offset;
    offset += (788 * n) / repoCount;
    return box(26 + x, 641, offset - x, 28, 0, palette[i]);
  })
  .join("");
const legend = langs
  .map(([name, n], i) => {
    const x = 27 + (i % 3) * 264,
      y = 703 + Math.floor(i / 3) * 30;
    return (
      box(x, y - 15, 15, 15, 4, palette[i]) +
      type(
        x + 24,
        y,
        `${name} · ${Math.round((100 * n) / repoCount)}%`,
        17,
        paper,
      )
    );
  })
  .join("");
const first = new Date(Date.UTC(year, 0, 1)).getUTCDay();
const cells = activity.days
  .map((count, i) => {
    const pos = first + i;
    const shade =
      count === 0
        ? "#26272a"
        : count < 3
          ? "#485822"
          : count < 7
            ? "#7a9632"
            : count < 12
              ? "#accd38"
              : lime;
    return box(
      29 + Math.floor(pos / 7) * 14.5,
      825 + (pos % 7) * 14,
      11.5,
      11.5,
      3,
      shade,
    );
  })
  .join("");
const avatar = `<g transform="translate(26 24)">
<rect width="122" height="122" rx="29" fill="#ccbaff"/>
<ellipse cx="63" cy="103" rx="38" ry="5" fill="#a494cc"/>
<path d="M37 63Q18 74 20 87Q24 93 36 80M84 60Q104 73 103 86Q99 92 87 79" fill="#46444f"/>
<path d="M35 56Q31 21 59 17Q88 13 89 53L94 78Q98 104 65 105Q29 106 31 84Z" fill="#555361"/>
<ellipse cx="62" cy="74" rx="23" ry="27" fill="#e2dfdf"/>
<ellipse cx="61" cy="43" rx="27" ry="26" fill="#181820"/>
<path d="M40 44Q40 27 54 35Q60 43 66 35Q82 26 83 44Q83 60 62 62Q40 60 40 44" fill="#fffaf0"/>
<circle cx="51" cy="43" r="3"/><circle cx="71" cy="43" r="3"/>
<path d="M56 48Q62 45 68 48L62 54Z" fill="#ef9432"/>
<path d="M40 99q13-5 17 4q-8 6-20 2ZM69 102q10-9 20-2l3 5q-14 4-23-3Z" fill="#302f36"/></g>`;
const summary = `My ${year} · @mie-intel. ${total.toLocaleString("en-US")} contributions, ${longest}-day longest streak. Best month ${month}, best weekday ${day}. ${activity.stars} stars. Primary languages by repository: ${langs.map(([name, n]) => name + " " + Math.round((100 * n) / repoCount) + "%").join(", ")}. Through ${activity.asOf}.`;
markup.push(
  await card(
    "year",
    840,
    982,
    summary,
    [
      box(0, 0, 840, 982, 28, ink),
      avatar,
      label(172, 52, "POLIKARPUS ARYA PRADHANIKA", paper, 16),
      big(166, 115, "My " + year, 80, paper),
      label(173, 150, "@mie-intel", "#ccbaff"),
      box(24, 174, 438, 222, 28, lime),
      label(47, 215, "CONTRIBUTIONS"),
      big(42, 315, total.toLocaleString("en-US"), total >= 100000 ? 76 : 100),
      monthlyBars,
      box(476, 174, 340, 222, 28, pink),
      label(498, 215, "LONGEST STREAK"),
      big(493, 307, longest, 99),
      type(499, 334, "days in a row", 23),
      streakMarks,
      mini(24, 266, lilac, "BEST MONTH", month, ink),
      mini(304, 238, orange, "BEST DAY", day, ink),
      mini(556, 260, blue, "STARS", activity.stars, paper),
      spark(778, 452, 0.85, paper),
      label(27, 618, "LANGUAGES", paper),
      end(812, 617, "Primary language by repository", 18),
      '<defs><clipPath id="bar"><rect x="26" y="641" width="788" height="28" rx="10"/></clipPath></defs>',
      `<g clip-path="url(#bar)">${segments}</g>`,
      legend,
      '<rect x="25" y="762" width="790" height="50" rx="18" fill="none" stroke="#66645e" stroke-width="2"/>',
      label(44, 794, "ACTIVITY CALENDAR", paper, 16),
      end(
        795,
        795,
        activity.days.filter((n) => n > 0).length + " active days",
        20,
      ),
      cells,
      label(28, 955, "GITHUB  /  YEAR IN REVIEW", "#b4b1ac", 14),
      end(811, 955, activity.asOf, 15, "#b4b1ac"),
    ].join("\n"),
  ),
);

const bio = profile.toolkit
  .map(
    ([category, items], i) =>
      label(30, 197 + i * 37, category.toUpperCase(), lilac, 15) +
      type(228, 197 + i * 37, items, 18, paper),
  )
  .join("");
markup.push(
  await card(
    "toolkit",
    840,
    378,
    "Developer & lifelong learner. " +
      profile.intro +
      " " +
      profile.toolkit.map((row) => row.join(": ")).join(". "),
    box(0, 0, 840, 378, 26, ink) +
      label(30, 43, "TOOLKIT", lime) +
      big(26, 97, "Developer & lifelong learner", 51, paper) +
      type(30, 141, profile.intro, 21, paper) +
      bio,
  ),
);
const levels = [
  ["Solved", leetcode.solved, lime],
  ["Easy", leetcode.easy, lilac],
  ["Medium", leetcode.medium, orange],
  ["Hard", leetcode.hard, pink],
];
markup.push(
  await card(
    "leetcode",
    840,
    177,
    "LeetCode · " + levels.map(([l, n]) => l + " " + n).join(", "),
    box(0, 0, 840, 177, 26, ink) +
      label(28, 40, "LEETCODE", paper) +
      levels
        .map(
          ([l, n, c], i) =>
            box(24 + 200 * i, 56, 190, 100, 16, c) +
            label(38 + 200 * i, 84, l.toUpperCase(), ink, 15) +
            big(37 + 200 * i, 139, n, 49),
        )
        .join(""),
  ),
);

function wrap(value, limit) {
  const lines = [];
  for (const word of value.trim().split(/\s+/)) {
    if (lines.length && lines.at(-1).length + word.length + 1 <= limit)
      lines[lines.length - 1] += " " + word;
    else lines.push(word);
  }
  return lines;
}
const ids = new Set();
for (const [i, job] of experience.entries()) {
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(job.id) ||
    ids.has(job.id) ||
    !job.role?.trim() ||
    !job.organization?.trim() ||
    (job.url && !job.url.startsWith("https://"))
  )
    throw new Error("Invalid experience: " + job.id);
  ids.add(job.id);
  const color = [lilac, orange][i % 2];
  const roles = wrap(job.role, 29);
  const details = [job.organization, job.period, job.description]
    .filter(Boolean)
    .flatMap((s) => wrap(s, 55));
  const h = 116 + (roles.length - 1) * 46 + details.length * 29;
  markup.push(
    await card(
      "experience-" + job.id,
      840,
      h,
      [job.role, ...details].join(" — "),
      box(0, 0, 840, h, 26, color) +
        label(30, 37, "WORK EXPERIENCE", ink, 15) +
        roles.map((s, j) => big(27, 88 + j * 46, s, 46)).join("") +
        details
          .map((s, j) => type(30, 75 + roles.length * 46 + j * 29, s, 23))
          .join("") +
        (job.url ? type(770, 64, "↗", 42) : ""),
      job.url,
    ),
  );
}
for (const row of profile.links) {
  const cards = [];
  for (const [name, title, url] of row) {
    cards.push(
      await card(
        name,
        360,
        78,
        title,
        box(1, 1, 358, 76, 16, ink) +
          label(20, 47, title, paper, 19) +
          type(316, 50, "↗", 30, lime),
        url,
        row.length === 2 ? "49%" : "32%",
      ),
    );
  }
  markup.push(cards.join("\n"));
}
await writeFile(new URL("README.md", root), markup.join("\n\n") + "\n");
