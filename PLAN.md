# Portfolio plan — personal github.io site

Goal: a personal portfolio on GitHub Pages that presents Mark Schuddeboom's work
and experience in an interactive, designer-grade way.

## Decisions (locked in)

- Stack: vanilla HTML/CSS/JS, no build step (full control for custom
  interactivity, zero friction on GitHub Pages)
- Content: curated top 4-6 projects, not everything
- URL: start at `https://balis199.github.io`; repo structured so a
  custom domain later is just a `CNAME` file + DNS record
- Style: dark, between "designer" and "dev aesthetic" — strong typography,
  refined spacing, subtle motion

## Proposed structure

```
Portfolio/
├── index.html            single-page site: hero, projects, experience, skills, contact
├── assets/
│   ├── css/style.css     design tokens (CSS custom properties), dark/light themes, responsive
│   ├── js/main.js        nav highlighting, theme toggle, scroll reveals, project filter
│   └── img/              portrait, project thumbnails, favicon, og-image
├── PLAN.md               this file
└── README.md             how to update content and deploy
```

## Content (sourced from CV + local repos)

- Hero: name, tagline, portrait, short bio (MSc Data Science student, background
  in architecture and human movement science, surf coach)
- Projects (curated 6, each: description, tech tags, links, thumbnail):
  1. UA-MM-fusion UAV detection (MSc thesis) — multimodal RGB-T fusion pipeline
  2. Bachelor thesis: 3D motion analysis of surfing — validating Xsens MVN IMU
     data against an Optitrack marker system on land, then a proof of concept
     in a wavepool; one of the first fully 3D analyses of surfing
  3. KNLTB internship — `intensitydata` Python package turning raw Hawkeye
     JSON into workload/intensity metrics for a tennis dashboard (SQL)
  4. USPC internship — 3D motion tracking of elite BMX riders (IMU + high-speed
     video) with a dashboard comparing two runs
  5. Applied machine learning — group project / finetuned models
  6. Agent-based modeling — Epstein & Axtell style project with notebooks
  (Big data course project held in reserve if a slot opens up)
- Experience timeline: KNLTB Python developer (Hawkeye data package), USPC
  3D motion researcher (BMX), teaching assistant (THUAS, MATLAB to Python lab
  migration), independent surfcoach, surfschool manager, data entry NOC*NSF
- Education: MSc Data Science (in progress), BSc Human Movement Science,
  BSc Architecture TU Delft, VWO
- Skills: Python, SQL, R, ML, data visualization, dashboard building
- Contact: email, GitHub, LinkedIn

## Interactivity checklist

- Sticky nav with active-section highlight and smooth scrolling
- Scroll-reveal animations via IntersectionObserver (respects prefers-reduced-motion)
- Dark/light theme toggle persisted in localStorage
- Filterable project grid (filter by topic/tech)
- Card hover effects; one signature element in the hero (animated gradient /
  canvas backdrop + typing tagline)
- Fully responsive, mobile nav

## Build & deploy steps

1. Scaffold files locally; preview with a local static server
2. `git init`, commit; create `<username>.github.io` repo on GitHub and push
   (Pages is automatic for that repo name; otherwise enable Pages on main/root)
3. Verify the live URL, check mobile rendering
4. Custom domain later: add `CNAME` + point DNS, no restructure needed

## Open items

- Final sign-off on the 6-project curation above and portrait photo choice
- LinkedIn URL for the contact section
