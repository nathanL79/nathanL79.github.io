# Nathan the King

A fancy, minimal 3D portfolio for **Nathan — the King**. Step into the hallway.

## Live

🌐 **[nathanL79.github.io](https://nathanL79.github.io)**

## What's inside

- **3D architectural hallway** — a white-minimal "tunnel" built with [Three.js](https://threejs.org) that you travel through as you scroll (camera fly-through + mouse parallax).
- **Low-poly 3D portrait bust** — a faceted, flat-shaded bust wearing a gold crown, waiting at the end of the hallway.
- **Oversized Anton typography** on a white gallery aesthetic.

No build step — plain HTML/CSS/JS + Three.js loaded from a CDN via an import map.

## Structure

```
├── index.html            # content, import map, scene mount
├── style.css             # all styling
├── scene.js              # Three.js hallway + bust + scroll/camera logic
├── clash-tanks.html      # playable game (CLASH OF TANKS: ARMORED WARFARE)
├── assets/
│   ├── portrait.jpg      # Nathan's portrait (gallery + hallway frames)
│   └── portrait-face.png # face cutout used on the 3D king bust
├── favicon.svg           # crown favicon
└── README.md
```

## Editing

- **Copy** — the text overlays and sections live in `index.html`.
- **Colors & fonts** — CSS variables at the top of `style.css`; the 3D scene's colors are in `scene.js` (materials + `scene.background` / fog).
- **The bust** — shape, scale, and materials are in `buildBust()` in `scene.js`.
- **Projects** — the gallery cards under "The gallery" in `index.html`.
- **Social links** — the contact section (GitHub + placeholders for X / Instagram / LinkedIn).

## Deploying

Push to `main`; GitHub Pages publishes automatically.

```bash
git add -A && git commit -m "Update site" && git push
```
