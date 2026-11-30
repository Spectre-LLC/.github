// Builds the black-and-white Spectre org profile page as one SVG.
// Usage: node poster.mjs <ascii.json> <out.svg>
// Self-contained (fonts inlined) because GitHub shows README images through <img>.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const [, , asciiPath, out] = process.argv;
const art = JSON.parse(readFileSync(asciiPath, 'utf8'));
// drop stray one- or two-character ticks floating in empty space: they read as noise, not shape
art.lines = art.lines.map((l) => l.replace(/(^|\s)[`'.]{1,2}(?=\s|$)/g, (m) => m.replace(/[`'.]/g, ' ')));
const b64 = (f) => readFileSync(path.join(here, f)).toString('base64');

const W = 1000, M = 56, CW = W - 2 * M;
const FG = '#ffffff', BODY = '#a3a3a3', LABEL = '#8c8c8c', RULE = '#ffffff', RULE_A = 0.16;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r = (n) => Math.round(n * 100) / 100;

const fonts = `
@font-face{font-family:A;font-weight:700;src:url(data:font/woff2;base64,${b64('fonts/mono700.woff2')}) format("woff2")}
@font-face{font-family:L;font-weight:500;src:url(data:font/woff2;base64,${b64('fonts/mono500.woff2')}) format("woff2")}
@font-face{font-family:G;font-weight:300;src:url(data:font/woff2;base64,${b64('fonts/go300.woff2')}) format("woff2")}
@font-face{font-family:G;font-weight:400;src:url(data:font/woff2;base64,${b64('fonts/go400.woff2')}) format("woff2")}
@font-face{font-family:G;font-weight:600;src:url(data:font/woff2;base64,${b64('fonts/go600.woff2')}) format("woff2")}`;

const css = `${fonts}
.a{font-family:A,ui-monospace,Menlo,Consolas,monospace;font-weight:700;white-space:pre}
.l{font-family:L,ui-monospace,Menlo,Consolas,monospace;font-weight:500;letter-spacing:.16em;text-transform:uppercase}
.g{font-family:G,"Segoe UI",system-ui,sans-serif}
@keyframes in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const hr = (y, x1 = M, x2 = W - M) => `<rect x="${r(x1)}" y="${r(y)}" width="${r(x2 - x1)}" height="1" fill="${RULE}" fill-opacity="${RULE_A}"/>`;
const vr = (x, y1, y2) => `<rect x="${r(x)}" y="${r(y1)}" width="1" height="${r(y2 - y1)}" fill="${RULE}" fill-opacity="${RULE_A}"/>`;
const label = (x, y, t, anchor = 'start', fill = LABEL, size = 12.5) =>
  `<text class="l" x="${r(x)}" y="${r(y)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${esc(t)}</text>`;
const text = (x, y, t, { size = 16, weight = 400, fill = BODY, anchor = 'start', extra = '' } = {}) =>
  `<text class="g" x="${r(x)}" y="${r(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(t)}</text>`;
function wrap(t, max) {
  const out = []; let line = '';
  for (const w of t.split(' ')) {
    if ((line + ' ' + w).trim().length > max) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}
const section = (y, title, idx) =>
  text(M, y, title, { size: 34, weight: 300, fill: FG }) + label(W - M, y, idx, 'end') + hr(y + 22);

let s = '';
let y = 0;

// ---- top bar
s += label(M, 38, 'Spectre LLC', 'start', FG);
s += label(W / 2, 38, 'System integrator', 'middle');
s += label(W - M, 38, 'Tbilisi, Georgia — est. 2017', 'end');
s += hr(62, 0, W);

// ---- ASCII logo
const adv = CW / art.cols, fs = adv / 0.6, lh = fs * 1.2;
const artTop = 116;
s += `<g class="a" font-size="${r(fs)}">`;
art.lines.forEach((line, i) => {
  if (!line.trim()) return;
  const k = art.kinds[i];
  // the hatched flag above the t is set in grey, everything else in white
  let spans = ''; let cur = null; let buf = '';
  const flush = () => { if (buf) spans += cur === 'f' ? `<tspan fill="${BODY}">${esc(buf)}</tspan>` : esc(buf); buf = ''; };
  [...line].forEach((ch, j) => { const kind = k[j] === 'f' ? 'f' : 'x'; if (kind !== cur) { flush(); cur = kind; } buf += ch; });
  flush();
  s += `<text x="${M}" y="${r(artTop + (i + 1) * lh - lh * 0.26)}" fill="${FG}" xml:space="preserve" style="animation:in .5s ${r(0.08 + i * 0.045)}s both">${spans}</text>`;
});
s += '</g>';
y = artTop + art.rows * lh;

// ---- intro
y += 76;
const introTop = y;
s += text(M, introTop + 10, 'We design, build and secure', { size: 38, weight: 300, fill: FG });
s += text(M, introTop + 56, 'the IT your business runs on.', { size: 38, weight: 300, fill: FG });
const introBody = 'Networks, server rooms, data centres and security systems for banks, hospitals, universities and government across Georgia. One team from the first assessment to 24/7 support.';
wrap(introBody, 38).forEach((l, i) => { s += text(616, introTop - 6 + i * 25, l, { size: 17 }); });
y = introTop + 112;

// ---- facts
s += hr(y);
const facts = [['2017', 'Founded in Tbilisi'], ['40+', 'Projects delivered'], ['49', 'Branches, one rollout'], ['24/7', 'Incident response']];
const fw = CW / 4;
facts.forEach(([n, l], i) => {
  const x = M + i * fw;
  if (i) s += vr(x, y, y + 124);
  const tx = x + (i ? 24 : 0);
  s += text(tx, y + 68, n, { size: 48, weight: 300, fill: FG });
  s += label(tx, y + 100, l, 'start', LABEL, 12);
});
y += 124;
s += hr(y);

// ---- what we do
y += 80;
s += section(y, 'What we do', '01');
const colsTop = y + 22, colW = CW / 3;
const pillars = [
  ['Build', 'Solutions', 'We design and deliver the systems, from rack to firewall to fire suppression.',
    ['IT infrastructure', 'Security solutions', 'Server rooms & data centres', 'Building management', 'Healthcare & hospitality']],
  ['Run', 'Services', 'We audit, monitor and maintain what you have, and answer critical incidents around the clock.',
    ['Network infrastructure', 'Servers & storage', 'Server rooms', 'Cyber security', 'Video surveillance']],
  ['Advise', 'Consulting', 'We help you decide where to invest, what to fix first and how to stay compliant.',
    ['IT strategy & budgeting', 'IT & security assessment', 'Governance, risk, compliance', 'Physical security', 'Medical standards']],
];
let colsBottom = 0;
pillars.forEach(([tag, title, body, items], i) => {
  const x = M + i * colW, tx = x + (i ? 24 : 0), inner = colW - (i ? 24 : 0) - 20;
  let cy = colsTop + 44;
  s += label(tx, cy, tag);
  cy += 46; s += text(tx, cy, title, { size: 32, weight: 400, fill: FG });
  cy += 34;
  wrap(body, 29).forEach((l, j) => { s += text(tx, cy + j * 23, l, { size: 16.5 }); });
  cy = colsTop + 44 + 46 + 34 + 4 * 23 + 20;
  items.forEach((it, j) => {
    const ry = cy + j * 34;
    s += hr(ry, tx, tx + inner);
    s += `<text class="l" x="${r(tx)}" y="${r(ry + 22)}" font-size="11.5" fill="${LABEL}">${String(j + 1).padStart(2, '0')}</text>`;
    s += text(tx + 32, ry + 22, it, { size: 15.5, fill: FG });
  });
  colsBottom = Math.max(colsBottom, cy + items.length * 34 + 22);
});
s += vr(M + colW, colsTop, colsBottom) + vr(M + 2 * colW, colsTop, colsBottom);
y = colsBottom;
s += hr(y);

// ---- how we work
y += 80;
s += section(y, 'How we work', '02');
const stepsTop = y + 22;
const steps = [
  ['Discover', 'Frame the right challenge to solve, and the solution worth building.'],
  ['Elaborate', 'Define every detail needed before implementation starts.'],
  ['Optimize', 'Improve the solution in place and re-check the technology choice.'],
];
steps.forEach(([t, d], i) => {
  const x = M + i * colW, tx = x + (i ? 24 : 0);
  s += `<text class="g" x="${r(tx - 4)}" y="${r(stepsTop + 108)}" font-size="96" font-weight="300" fill="none" stroke="${FG}" stroke-width="1">${i + 1}</text>`;
  if (i < 2) s += `<text class="g" x="${r(x + colW - 20)}" y="${r(stepsTop + 60)}" font-size="20" font-weight="300" fill="${LABEL}" text-anchor="end">→</text>`;
  s += text(tx, stepsTop + 156, t, { size: 26, weight: 400, fill: FG });
  wrap(d, 29).forEach((l, j) => { s += text(tx, stepsTop + 186 + j * 23, l, { size: 16.5 }); });
});
const stepsBottom = stepsTop + 186 + 2 * 23 + 30;
s += vr(M + colW, stepsTop, stepsBottom) + vr(M + 2 * colW, stepsTop, stepsBottom);
y = stepsBottom;
s += hr(y);

// ---- contact
y += 80;
s += section(y, 'Contact', '03');
const cTop = y + 22, cw4 = CW / 4;
const contact = [
  ['Web', ['spectregeorgia.com']],
  ['Email', ['info@spectregeorgia.com']],
  ['Phone', ['+995 32 219 44 22']],
  ['Office', ['34a Otar Lortkipanidze St', 'Tbilisi 0114, Georgia']],
];
contact.forEach(([l, v], i) => {
  const x = M + i * cw4, tx = x + (i ? 24 : 0);
  s += label(tx, cTop + 42, l);
  v.forEach((line, j) => { s += text(tx, cTop + 74 + j * 23, line, { size: 16, fill: FG }); });
  if (i) s += vr(x, cTop, cTop + 112);
});
y = cTop + 112;
s += hr(y, 0, W);

// ---- bottom bar
y += 38;
s += label(M, y, 'Cisco Partner of the Year — Education, 2023');
s += label(W - M, y, 'Spectre LLC', 'end', FG);
const H = Math.round(y + 26);

const aria = 'Spectre logo in ASCII art. We design, build and secure the IT your business runs on. What we do: Solutions (IT infrastructure, security, server rooms and data centres, building management, healthcare and hospitality); Services (network, servers and storage, server rooms, cyber security and video surveillance support); Consulting (IT strategy and budgeting, IT and security assessment, governance, risk and compliance, physical security, medical standards). How we work: Discover, Elaborate, Optimize. Contact: spectregeorgia.com, info@spectregeorgia.com, +995 32 219 44 22, 34a Otar Lortkipanidze St, Tbilisi 0114, Georgia.';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(aria)}">
<title>Spectre LLC, system integrator in Tbilisi</title>
<style>${css}</style>
<rect width="${W}" height="${H}" fill="#000"/>
${s}
</svg>`;
writeFileSync(out, svg);
console.log('wrote', out, W + 'x' + H, (Buffer.byteLength(svg) / 1024).toFixed(1) + ' KB');
