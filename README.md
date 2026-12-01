# balis199.github.io

Personal portfolio of Mark Schuddeboom, served by GitHub Pages at
<https://balis199.github.io>.

Vanilla HTML/CSS/JS, no build step. Dark theme by default with a light theme
toggle (persisted in localStorage).

## Structure

```
├── index.html            landing: hero (canvas backdrop + typing tagline), selected work, quick facts
├── projects.html         filterable grid of 6 curated projects, each card links to its detail page
├── project-*.html        one detail page per project (project-uav, -surf, -knltb, -bmx, -aml, -abm),
│                         scaffolded with summary + thumbnail, to be filled with details and pictures
├── about.html            bio, experience timeline, education, skills
├── contact.html          email, GitHub, LinkedIn
├── feedback/             saved feedback exports (JSON) from feedback mode, input for the next iteration
├── assets/
│   ├── css/style.css         design tokens (CSS custom properties) + all component styles
│   ├── js/feedback-config.js SINGLE on/off switch for the feedback system (enabled: true/false)
│   ├── js/feedback.js        feedback overlay (only runs when the config enables it)
│   ├── js/main.js            theme toggle, mobile nav, scroll reveals, project filter, hero canvas/typing
│   └── img/                  favicon, per-project SVG thumbnails, og-image
├── PLAN.md               content plan and open items
└── README.md             this file
```

## Editing content

- Pages are plain HTML; the sidebar markup is duplicated in each page, so keep
  it identical across the four files.
- Projects live as `<article class="card project-card" data-categories="...">`
  in `projects.html`. Categories feed the filter buttons (`all`, `ml`,
  `sport`, `data`, `sim`). Each card links (whole card, via `.card-link`) to
  its detail page `project-<slug>.html`; add a new project by adding a card
  plus a detail page and linking them.
- Colors, spacing and type live as CSS custom properties at the top of
  `assets/css/style.css`; the light theme is the `[data-theme="light"]` block.
- New images go in `assets/img/`.

## Feedback mode (for iterating on the design)

The site has a built-in feedback overlay, controlled by one setting:
`window.FEEDBACK_CONFIG.enabled` in `assets/js/feedback-config.js`.
Set it to `false` to ship the site without any feedback UI.

When enabled, an `FB` button appears bottom-right on every page. Click it to
enter feedback mode (it stays on across pages via sessionStorage, Esc exits):

- click or right-click any element to attach a note to it,
- the element gets a numbered outline badge, hover shows a dashed outline,
- entries (page, CSS path, element snippet, coordinates, note, timestamp) are
  stored in localStorage and listed in the panel,
- `Copy JSON` or `Download` exports everything as JSON. Save that file in this
  repo (e.g. `feedback/portfolio-feedback-YYYY-MM-DD.json`) or paste it in a
  message, and it becomes the input for the next iteration.

## Preview locally

```
python -m http.server 8000
```

then open <http://localhost:8000>.

## Deploy

GitHub Pages serves this repo automatically from `main` at the repo root, so
deploying is just:

```
git add -A && git commit -m "Update site" && git push
```

A custom domain later only needs a `CNAME` file at the repo root plus a DNS
record.
