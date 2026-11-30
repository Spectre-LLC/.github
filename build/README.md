# Org page build

`profile/spectre.svg` is the Spectre-LLC organisation page on GitHub. This folder builds it.

It is one self-contained SVG: GitHub shows README images through `<img>`, which cannot load
outside fonts or files, so the fonts are inlined.

## Change the text or layout

Edit `poster.mjs`, then:

```bash
npm run page
```

`poster.mjs` needs only Node. It reads `ascii.json` (the logo, already converted) and the fonts
in `fonts/`, and writes `../profile/spectre.svg`.

## Change the ASCII logo

`logo2ascii.mjs` converts `assets/spectre-white.webp` into ASCII in headless Chrome. For each
character cell it draws every printable character in Fira Mono Bold and keeps the one whose
shape best matches the logo there. Solid areas are filled with `8`, and the magenta flag over
the t becomes `/` hatching, shown in grey on the page.

```bash
npm install            # Playwright and its Chromium, once
npx playwright install chromium
npm run build          # ascii.json, then the page
```

The arguments are `<columns> <fill> <out.json>`; the page uses `120 eight ascii.json`.
`poster.mjs` also drops lone stray ticks from the art.

## Fonts

`fonts/` holds Latin-only subsets of FiraGO (300, 400, 600) and Fira Mono (500, 700), both under
the SIL Open Font License 1.1 (see the `OFL-*.txt` files). They were cut with fontTools:

```bash
pyftsubset <font>.woff2 --flavor=woff2 --output-file=<out>.woff2 \
  --unicodes="U+0020-007E,U+00B7,U+2013,U+2014,U+2192,U+2197"
```

Check the page in GitHub's light and dark themes before pushing: everything outside the SVG
follows the viewer's theme.

This repo is public and is the first result when people search GitHub for Spectre. Its file list
shows each entry's latest commit message, so write commit messages for visitors.

## Avatar

`avatar/avatar.svg` is the org avatar: the Spectre t on black, with the flag in the page's grey
(`#a3a3a3`). It was traced by hand from the brand mark, which only exists as a small raster.
`avatar/avatar.png` is the 1000×1000 export that is uploaded; `npm run avatar` re-exports it. GitHub has no API for org avatars,
so a new one goes in through Organization settings → General → Profile picture.
