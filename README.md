# Alan Afandi, S.T. — Career Dashboard & Mining Data Portfolio

Interactive web dashboard and technical portfolio built with **React, Vite, Tailwind CSS, Recharts**, and a **Python data-sync pipeline** (`scripts/sync_from_vault.py`) that transforms YAML resumes, CSV drilling metrics, and Markdown job-application notes into structured JSON.

## Key Features

1. **Interactive Profile & Dual-Role CV (`Profile & CV`):**
   - Switch between **Integrated**, **Geologist**, and **Data Analyst** perspectives, plus **EN / ID** language toggle.
   - Filterable career timeline (*Data & BI*, *3D & GIS*, *Field Ops*) and direct PDF resume downloads.
2. **Live Mining Data Portfolio (`Data Portfolio`):**
   - Interactive **Nickel Laterite Drilling & Core Recovery Analytics (2020–2024)** powered by real aggregated drilling statistics (`1,736` holes, `39,251.85 m`, `42,746` samples, `98.94%` avg recovery) with site filters.
   - Case studies on the **Integrated Reclamation Strategic Dashboard (1,789.70 Ha)** and **PostgreSQL / QA-QC Exploration Database Architecture**.
3. **Privacy-Aware Job Application Tracker (`Job Tracker`):**
   - **Localhost (`Private Local Mode`):** Reads `public/data/tracker_private.json` synced directly from Obsidian vault Markdown frontmatter (gitignored so personal applications stay private).
   - **GitHub Pages (`Public Demo Mode`):** Automatically falls back to `public/data/tracker_demo.json` with anonymized sample pipeline data.

## Local Usage

```bash
# 1. Sync latest CV YAML, Drilling CSV, and Obsidian tracker notes
npm run sync

# 2. Run local development server
npm run dev

# 3. Build production bundle
npm run build
```

## GitHub Pages Deployment

Push to the `main` branch — `.github/workflows/deploy.yml` automatically builds and deploys `dist/` to GitHub Pages.
