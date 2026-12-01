# AGENTS.md — personal portfolio (balis199.github.io)

Repo-specific instructions for building the personal portfolio site in this
folder. The global `~/.vibe/AGENTS.md` targets the UA-MM-fusion-UAV-detection
repo and does not apply here.

## Stack and structure

- Vanilla HTML/CSS/JS only. No build step, no frameworks, no npm.
- Multi-page site with a fixed left navigation sidebar: `index.html` (landing),
  `projects.html`, `about.html`, `contact.html`. Shared layout: `<aside>` nav +
  `<main>` content. All styling in `assets/css/style.css`, all behavior in
  `assets/js/main.js`, images in `assets/img/`.
- On mobile the left nav collapses into a top bar with a hamburger toggle.
- Design tokens (colors, spacing, type scale) as CSS custom properties at the
  top of `style.css`. Dark theme is the default; light theme via
  `data-theme="light"` on `<html>`, persisted in localStorage.
- Responsive by default (mobile-first); respect `prefers-reduced-motion`.
- No em dashes in user-facing text, comments, or docs; use colons, commas,
  or hyphens in structural roles only.

## Content

- Real content only, sourced from the CV and internship/thesis documents on
  the Desktop (`CV-Mark-Schuddeboom.pdf`, `Stagerapport KNLTB.pdf`,
  `Stagerapport_USPC.pdf`, `Thesis 3d bewegingsanalyse bij surfen.docx`).
- Narrative angle: sport science + data science (surfing thesis, BMX
  internship, surf coach). Landing hero is a big typographic statement.
- Project cards: title, one-paragraph description, tech tags, links
  (GitHub/demo/report), thumbnail in `assets/img/`.
- Keep personal contact details (phone, address) off the site; email, GitHub,
  LinkedIn only.

## Workflow

- Preview locally with any static server (e.g. `python -m http.server`) before
  pushing; iterate visually with the browser.
- Deploy: `git init` here, create the `balis199.github.io` repo on GitHub,
  push `main`. Pages serves automatically from the repo root.
- Custom domain later: add a `CNAME` file at the root plus DNS records; no
  restructure needed.
- Update `README.md` when structure or commands change.
