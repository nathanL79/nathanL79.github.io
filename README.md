# Nathan the King

The personal website of **Nathan — the King**. A minimal, elegant single-page site.

## Live

🌐 **[nathanL79.github.io](https://nathanL79.github.io)**

## Stack

Plain, dependency-free HTML + CSS + a few lines of vanilla JS. No build step — just static files served by GitHub Pages.

## Structure

```
├── index.html      # page content & structure
├── style.css       # all styling (design tokens at the top)
├── script.js       # reveal-on-scroll + footer year
├── favicon.svg     # crown favicon
└── README.md
```

## Editing

- **Your name / tagline / copy** — all in `index.html`.
- **Colors & fonts** — the CSS variables at the top of `style.css`.
- **Projects** — the three cards under the "Work" section in `index.html`.
- **Social links** — the "Elsewhere" links in the contact section (currently GitHub + placeholders for X, Instagram, LinkedIn).

## Deploying

This repo is a GitHub Pages site. Push to the `main` branch and the site publishes automatically at `https://nathanL79.github.io`.

```bash
git add -A
git commit -m "Update site"
git push
```
