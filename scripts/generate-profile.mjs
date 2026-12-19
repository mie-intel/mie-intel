import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = resolve(root, 'assets/profile');
const width = 840;
const font = '-apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif';

const themes = {
  dark: {
    background: '#101011',
    edge: '#555056',
    text: '#faf7ef',
    muted: '#A1A1AA',
    green: '#d5ff39',
    glow: '#30371b',
  },
  light: {
    background: '#faf7ef',
    edge: '#E2E2E7',
    text: '#19191C',
    muted: '#626269',
    green: '#455800',
    glow: '#d5ff39',
  },
};

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

function svg(height, title, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title">
  <title id="title">${escape(title)}</title>
  <g font-family="${font}">
${content}
  </g>
</svg>\n`;
}

function hero(theme, stats, roleCount) {
  const pixelRows = [
    '....kkkk....', '...kkkkkk...', '..kkwwwwkk..', '..kwkwwkwk..',
    '..kwwyywwk..', '...kwyywk...', '..ggwwwwgg..', '.ggwwwwwwgg.',
    '.kgwwwwwwgk.', '..ggwwwwgg..', '...gggggg...', '..yyy..yyy..',
  ];
  const colors = { k: '#151518', w: '#fff9ed', y: '#ff832b', g: '#72717c' };
  const penguin = pixelRows.flatMap((row, y) => Array.from(row, (cell, x) =>
    colors[cell] ? `<rect x="${48 + x * 9}" y="${42 + y * 9}" width="9" height="9" fill="${colors[cell]}"/>` : ''
  )).join('');
  const levels = [
    ['Easy', stats.easy, '#c6b3ff'], ['Medium', stats.medium, '#ff792d'], ['Hard', stats.hard, '#3944f5'],
  ];
  const tiles = levels.map(([label, count, color], index) => {
    const x = 24 + index * 268;
    return `<g transform="translate(${x} 363)">
      <rect width="256" height="75" rx="20" fill="${color}"/>
      <text x="20" y="46" class="label" fill="${index === 2 ? '#fff' : '#101011'}">${label.toUpperCase()}</text>
      <text x="232" y="53" text-anchor="end" class="count" fill="${index === 2 ? '#fff' : '#101011'}">${count}</text></g>`;
  }).join('');
  return svg(462, 'Polikarpus Arya Pradhanika — Developer and lifelong learner', `<style>
    .label {font: bold 18px monospace; letter-spacing: 1px}
    .count {font: 900 48px Arial,sans-serif}
  </style>
  <rect width="840" height="462" rx="26" fill="${theme.background}"/>
  <rect x="24" y="18" width="156" height="156" rx="38" fill="#d4c8fc"/>${penguin}
  <g fill="${theme.text}"><text x="202" y="56" class="label">@mie-intel</text>
  <text x="199" y="110" font-size="49" font-weight="900" letter-spacing="-2">Polikarpus Arya Pradhanika</text>
  <text x="202" y="147" font-size="24">Developer &amp; lifelong learner</text></g>
  <g fill="#101011">
  <rect x="24" y="192" width="451" height="159" rx="26" fill="#d5ff39"/>
  <text x="46" y="231" class="label">LEETCODE SOLVED</text>
  <text x="42" y="327" font-size="98" font-weight="900">${stats.solved}</text>
  <path d="m362 268-20 20 20 20m46-40 20 20-20 20m-13-52-18 64" stroke="currentColor" stroke-width="8" fill="none"/>
  <rect x="487" y="192" width="329" height="159" rx="26" fill="#ff51ac"/>
  <text x="509" y="231" class="label">LEADERSHIP ROLES</text>
  <text x="505" y="327" font-size="98" font-weight="900">${roleCount}</text>
  <path d="M745 264q0 30 30 33-30 3-30 33-2-30-32-33 30-3 32-33Z"/></g>
  ${tiles}`);
}

function wrap(value, limit) {
  const lines = [];
  let line = '';
  for (const word of value.trim().split(/\s+/)) {
    if (line && line.length + word.length + 1 > limit) {
      lines.push(line);
      line = '';
    }
    line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function experienceCard(experience, theme) {
  const roleLines = wrap(experience.role, 36);
  const organizationLines = wrap(experience.organization, 52);
  const detailLines = [
    ...organizationLines,
    ...(experience.period ? wrap(experience.period, 52) : []),
    ...(experience.description ? wrap(experience.description, 64) : []),
  ];
  const roleStart = 80;
  const detailStart = roleStart + (roleLines.length - 1) * 37 + 37;
  const height = detailStart + (detailLines.length - 1) * 30 + 28;
  const roleText = roleLines.map((line, index) =>
    `    <text x="38" y="${roleStart + index * 37}" font-size="36" font-weight="800" letter-spacing="-.7" fill="${theme.text}">${escape(line)}</text>`);
  const details = detailLines.map((line, index) =>
    `    <text x="38" y="${detailStart + index * 30}" font-size="23" fill="${theme.muted}">${escape(line)}</text>`);
  const arrow = experience.url ? `    <circle cx="792" cy="42" r="21" fill="${theme.glow}"/>\n    <path d="M784 50l16-16m-13 0h13v13" fill="none" stroke="${theme.green}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : '';

  return svg(height, `${experience.role} at ${experience.organization}`, `    <rect x="1" y="1" width="838" height="${height - 2}" rx="20" fill="${theme.background}" stroke="${theme.edge}"/>
<rect x="16" y="20" width="6" height="${height - 40}" rx="3" fill="${theme.green}"/>
    <text x="38" y="35" font-family="monospace" font-size="16" font-weight="bold" letter-spacing="2" fill="${theme.green}">WORK EXPERIENCE</text>
${roleText.join('\n')}
${details.join('\n')}
${arrow}`);
}

function picture(name, alt, url) {
  const markup = `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/profile/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/profile/${name}-light.svg">
  <img alt="${escape(alt)}" src="./assets/profile/${name}-light.svg" width="100%">
</picture>`;
  return url ? `<a href="${escape(url)}">${markup}</a>` : markup;
}

const experiences = JSON.parse(await readFile(resolve(root, 'data/experience.json'), 'utf8'));
const { leetcode } = JSON.parse(await readFile(resolve(root, 'stats.json'), 'utf8'));
const ids = new Set();
for (const experience of experiences) {
  if (typeof experience.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(experience.id) || ids.has(experience.id)) {
    throw new Error(`Experience IDs must be unique lowercase slugs: ${experience.id}`);
  }
  if (!experience.role?.trim() || !experience.organization?.trim()) {
    throw new Error(`Role and organization are required for ${experience.id}`);
  }
  if (experience.url && !/^https:\/\//.test(experience.url)) {
    throw new Error(`Use an HTTPS URL for ${experience.id}`);
  }
  ids.add(experience.id);
}

await mkdir(assets, { recursive: true });
for (const [name, theme] of Object.entries(themes)) {
  await writeFile(resolve(assets, `hero-${name}.svg`), hero(theme, leetcode, experiences.length));
  for (const experience of experiences) {
    await writeFile(resolve(assets, `experience-${experience.id}-${name}.svg`), experienceCard(experience, theme));
  }
}

const career = experiences.map((experience) => {
  const alt = [experience.role, experience.organization, experience.period, experience.description].filter(Boolean).join(' — ');
  return picture(`experience-${experience.id}`, alt, experience.url);
}).join('\n\n');

const readmePath = resolve(root, 'README.md');
const readme = await readFile(readmePath, 'utf8');
const start = '<!-- EXPERIENCE:START -->';
const end = '<!-- EXPERIENCE:END -->';
if (!readme.includes(start) || !readme.includes(end)) {
  throw new Error('Missing experience section markers in README.md');
}
const updated = `${readme.slice(0, readme.indexOf(start) + start.length)}\n\n${career}\n\n${readme.slice(readme.indexOf(end))}`;
await writeFile(readmePath, updated);
console.log(`Generated profile graphics and ${experiences.length} experience cards.`);
