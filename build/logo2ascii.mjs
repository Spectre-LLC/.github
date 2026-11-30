// Converts the Spectre logo into shape-matched ASCII art.
// Usage: node logo2ascii.mjs <cols> <fill: eight|dense|word|at> <out.json>
// Set PLAYWRIGHT_MODULE to a Playwright index.mjs path to use a copy installed elsewhere.
// Runs in headless Chrome so the logo and the bold monospace glyphs are rasterised the same way.
// Each cell takes the glyph whose ink best matches the logo at that spot; solid cells get a fill
// pattern, and the magenta flag over the t gets diagonal hatching.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const [, , colsArg = '120', fill = 'eight', out = 'ascii.json'] = process.argv;
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const logo = 'data:image/webp;base64,' + readFileSync(path.join(here, 'assets/spectre-white.webp')).toString('base64');
const font = 'data:font/woff2;base64,' + readFileSync(path.join(here, 'fonts/mono700.woff2')).toString('base64');

const pwModule = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(pwModule ? pathToFileURL(pwModule).href : 'playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
const result = await page.evaluate(async ({ logo, font, cols, fill }) => {
  const SW = 12, SH = 24;              // sub-samples per cell; cell aspect 1:2 like Fira Mono at line-height 1.2
  const ff = new FontFace('B', `url(${font})`, { weight: '700' });
  await ff.load(); document.fonts.add(ff);
  const img = new Image(); img.src = logo; await img.decode();

  // --- glyph bitmaps
  const fs = SW / 0.6;                 // font size where the advance equals SW
  const chars = [];
  for (let c = 33; c < 127; c++) chars.push(String.fromCharCode(c));
  const gc = document.createElement('canvas'); gc.width = SW; gc.height = SH;
  const g = gc.getContext('2d', { willReadFrequently: true });
  const glyphs = chars.map((ch) => {
    g.clearRect(0, 0, SW, SH);
    g.font = `700 ${fs}px B`; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    g.fillText(ch, 0, SH * 0.74);
    const d = g.getImageData(0, 0, SW, SH).data;
    const v = new Float32Array(SW * SH); let sum = 0;
    for (let i = 0; i < v.length; i++) { v[i] = d[i * 4 + 3] / 255; sum += v[i]; }
    return { ch, v, ink: sum / v.length };
  });
  const maxInk = Math.max(...glyphs.map((x) => x.ink));

  // --- logo raster, trimmed to its ink
  const tc = document.createElement('canvas'); tc.width = img.width; tc.height = img.height;
  const t = tc.getContext('2d'); t.drawImage(img, 0, 0);
  const td = t.getImageData(0, 0, img.width, img.height).data;
  let x0 = img.width, y0 = img.height, x1 = 0, y1 = 0;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (td[(y * img.width + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const rows = Math.round((cols * SW) * (bh / bw) / SH);
  const W = cols * SW, H = rows * SH;
  const lc = document.createElement('canvas'); lc.width = W; lc.height = H;
  const l = lc.getContext('2d', { willReadFrequently: true });
  l.imageSmoothingQuality = 'high';
  l.drawImage(img, x0, y0, bw, bh, 0, 0, W, H);
  const ld = l.getImageData(0, 0, W, H).data;
  const letter = new Float32Array(W * H), flag = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = ld[i * 4], gg = ld[i * 4 + 1], a = ld[i * 4 + 3] / 255;
    const magenta = r > 150 && gg < 120;
    (magenta ? flag : letter)[i] = a;
  }

  const patch = (buf, cx, cy) => {
    const p = new Float32Array(SW * SH); let s = 0;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const v = buf[(cy * SH + y) * W + cx * SW + x]; p[y * SW + x] = v; s += v;
    }
    return { p, mean: s / p.length };
  };
  const best = (p, set) => {
    let bestG = null, bestE = Infinity;
    for (const gl of set) {
      let e = 0;
      for (let i = 0; i < p.length; i++) { const dd = p[i] * maxInk * 1.6 - gl.v[i]; e += dd * dd; }
      if (e < bestE) { bestE = e; bestG = gl; }
    }
    return bestG.ch;
  };
  const EDGE = { dense: null, word: null, at: null, eight: String.raw`dbqpPYo8.,:'"_-|/\()[]<>J7L` + '`' };
  const edgeSet = EDGE[fill] ? glyphs.filter((x) => EDGE[fill].includes(x.ch)) : glyphs.filter((x) => !'#@&%$'.includes(x.ch));
  const flagSet = glyphs.filter((x) => "/'`,.-_".includes(x.ch));
  const DENSE = '#@%&8$BWM';
  const WORD = 'SPECTRE';
  const out = []; const kinds = [];
  let wi = 0; let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let cy = 0; cy < rows; cy++) {
    let line = '', kline = '';
    for (let cx = 0; cx < cols; cx++) {
      const L = patch(letter, cx, cy), F = patch(flag, cx, cy);
      if (F.mean > L.mean && F.mean > 0.06) {
        line += F.mean > 0.55 ? '/' : best(F.p, flagSet); kline += 'f';
      } else if (L.mean < 0.1) { line += ' '; kline += ' '; }
      else if (L.mean > 0.9) {
        const ch = fill === 'word' ? WORD[wi++ % WORD.length] : fill === 'at' ? '@' : fill === 'eight' ? '8' : DENSE[Math.floor(rnd() * DENSE.length)];
        line += ch; kline += 's';
      } else { line += best(L.p, edgeSet); kline += 'e'; }
    }
    out.push(line.replace(/\s+$/, '')); kinds.push(kline);
  }
  return { cols, rows, lines: out, kinds, logo: { w: img.width, h: img.height, bw, bh } };
}, { logo, font, cols: Number(colsArg), fill });
await browser.close();
writeFileSync(out, JSON.stringify(result, null, 1));
console.log(result.lines.join('\n'));
console.log(result.cols + 'x' + result.rows, JSON.stringify(result.logo));
