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
   - **Localhost (`Private Local Mode`):** Reads the gitignored `.local-data/tracker_private.json` through the Vite localhost bridge. The file is outside `public/` and is never copied to the public build.
   - **GitHub Pages (`Public Demo Mode`):** Uses only `public/data/tracker_demo.json`; private tracker data is not included in `dist/`.

## Local Usage

```bash
# 1. Sync latest CV YAML, Drilling CSV, and Obsidian tracker notes
npm run sync

# 2. Run local development server
npm run dev

# 3. Build production bundle
npm run build
```

## Local Tracker Bridge

The private tracker is stored at `.local-data/tracker_private.json`, outside Vite's public asset directory. `npm run sync` regenerates it from the Obsidian application notes, while the Vite development server exposes it only through `/api/tracker/data` on localhost. Do not expose the development server to a public network. The production build has no bridge and serves only the anonymized demo tracker.

Python dependencies for the sync and bridge scripts are `PyYAML` and the Python standard library. Install the dependency if needed with `python3 -m pip install PyYAML`.

## GitHub Pages Deployment

Push to the `main` branch — `.github/workflows/deploy.yml` automatically builds and deploys `dist/` to GitHub Pages. The deployment should contain `tracker_demo.json` only; `npm run build` removes and recreates `dist/` from public assets.
