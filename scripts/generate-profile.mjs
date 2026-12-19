import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = resolve(root, 'assets/profile');
const width = 840;
const font = '-apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif';

const themes = {
  dark: {
    background: '#18181A',
    edge: '#303033',
    text: '#F5F5F7',
    muted: '#A1A1AA',
    green: '#1ED760',
    glow: '#145C38',
  },
  light: {
    background: '#F5F5F7',
    edge: '#E2E2E7',
    text: '#19191C',
    muted: '#626269',
    green: '#127B3D',
    glow: '#C2EBD1',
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

function hero(theme) {
  return svg(280, 'Polikarpus Arya Pradhanika — Developer and lifelong learner', `    <defs>
      <linearGradient id="surface" x1="0" y1="1" x2="1" y2="0">
        <stop stop-color="${theme.background}"/>
        <stop offset="1" stop-color="${theme.glow}"/>
      </linearGradient>
      <radialGradient id="halo">
        <stop stop-color="${theme.green}" stop-opacity=".24"/>
        <stop offset="1" stop-color="${theme.green}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="round"><rect x="1" y="1" width="838" height="278" rx="26"/></clipPath>
    </defs>
    <g clip-path="url(#round)">
      <rect width="840" height="280" fill="url(#surface)"/>
      <circle cx="742" cy="148" r="222" fill="url(#halo)"/>
      <g fill="none" stroke="${theme.green}" stroke-width="1.5" opacity=".45">
        <ellipse cx="740" cy="146" rx="95" ry="95"/>
        <ellipse cx="740" cy="146" rx="120" ry="120"/>
        <ellipse cx="740" cy="146" rx="145" ry="145"/>
        <ellipse cx="740" cy="146" rx="170" ry="170"/>
        <ellipse cx="740" cy="146" rx="195" ry="195"/>
      </g>
      <circle cx="740" cy="146" r="11" fill="${theme.green}"/>
      <rect x="0" y="0" width="565" height="280" fill="${theme.background}" opacity=".12"/>
    </g>
    <rect x="1" y="1" width="838" height="278" rx="26" fill="none" stroke="${theme.edge}"/>
    <text x="42" y="57" font-size="19" font-weight="600" fill="${theme.green}">@mie-intel</text>
    <text x="39" y="124" font-size="49" font-weight="700" letter-spacing="-2" fill="${theme.text}">Polikarpus Arya</text>
    <text x="39" y="179" font-size="49" font-weight="700" letter-spacing="-2" fill="${theme.text}">Pradhanika.</text>
    <text x="42" y="233" font-size="23" fill="${theme.muted}">Developer &amp; lifelong learner.</text>`);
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
  const roleStart = 48;
  const detailStart = roleStart + (roleLines.length - 1) * 37 + 37;
  const height = detailStart + (detailLines.length - 1) * 30 + 28;
  const roleText = roleLines.map((line, index) =>
    `    <text x="30" y="${roleStart + index * 37}" font-size="32" font-weight="650" letter-spacing="-.7" fill="${theme.text}">${escape(line)}</text>`);
  const details = detailLines.map((line, index) =>
    `    <text x="30" y="${detailStart + index * 30}" font-size="23" fill="${theme.muted}">${escape(line)}</text>`);
  const arrow = experience.url ? `    <circle cx="792" cy="42" r="21" fill="${theme.glow}"/>\n    <path d="M784 50l16-16m-13 0h13v13" fill="none" stroke="${theme.green}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : '';

  return svg(height, `${experience.role} at ${experience.organization}`, `    <rect x="1" y="1" width="838" height="${height - 2}" rx="20" fill="${theme.background}" stroke="${theme.edge}"/>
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
  await writeFile(resolve(assets, `hero-${name}.svg`), hero(theme));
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
