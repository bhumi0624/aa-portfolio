#!/usr/bin/env python3
"""
Syncs CV data (YAML), Drilling Statistics (CSV), CV PDFs, and Job Application
Tracker notes (Markdown frontmatter) from the Obsidian vault into JSON assets
for the Alan Career Dashboard.

Privacy design:
- `public/data/profile.json`       -> Public (CV & profile)
- `public/data/drilling_stats.json`-> Public (Aggregated drilling metrics)
- `public/data/tracker_demo.json`  -> Public (Anonymized demo pipeline for GitHub Pages)
- `.local-data/tracker_private.json` -> PRIVATE (gitignored; served only through localhost bridge)
"""

import csv
import datetime
import html
import json
import re
import shutil
from pathlib import Path

import yaml

VAULT_PORTFOLIO = Path("/home/alan/Obsidian-Notes/01 - Umum/CV & Portofolio")
PROJECT_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DATA = PROJECT_ROOT / "public" / "data"
PRIVATE_DATA = PROJECT_ROOT / ".local-data"
PRIVATE_TRACKER = PRIVATE_DATA / "tracker_private.json"
PUBLIC_CV = PROJECT_ROOT / "public" / "cv"


def clean_html(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = re.sub(r"<[^>]+>", "", text)
    return html.unescape(text).strip()


def clean_structure(obj):
    if isinstance(obj, str):
        return clean_html(obj)
    if isinstance(obj, list):
        return [clean_structure(x) for x in obj]
    if isinstance(obj, dict):
        return {k: clean_structure(v) for k, v in obj.items()}
    return obj


def anonymize_public_text(obj):
    replacements = (
        ("PT. Arga Morini Indotama", "Perusahaan B"),
        ("PT. Arga Morini Indah", "Perusahaan A"),
        ("PT. AMO", "Perusahaan B"),
        ("PT. AMI", "Perusahaan A"),
    )
    if isinstance(obj, str):
        for source, replacement in replacements:
            obj = obj.replace(source, replacement)
        obj = re.sub(r"\s*\((?:AMI|AMO)\)", "", obj)
        obj = re.sub(r"\bAMO\b", "Perusahaan B", obj)
        obj = re.sub(r"\bAMI\b", "Perusahaan A", obj)
        return obj
    if isinstance(obj, list):
        return [anonymize_public_text(item) for item in obj]
    if isinstance(obj, dict):
        return {key: anonymize_public_text(value) for key, value in obj.items()}
    return obj


def serialize_dates(obj):
    if isinstance(obj, (datetime.date, datetime.datetime)):
        return obj.isoformat()
    if isinstance(obj, list):
        return [serialize_dates(x) for x in obj]
    if isinstance(obj, dict):
        return {k: serialize_dates(v) for k, v in obj.items()}
    return obj


def sync_profiles():
    profiles = {}
    for lang, filename in [("en", "cv_en.yaml"), ("id", "cv_id.yaml")]:
        src = VAULT_PORTFOLIO / "data" / filename
        with open(src, "r", encoding="utf-8") as f:
            raw = yaml.safe_load(f)
        public_profile = serialize_dates(anonymize_public_text(clean_structure(raw)))
        public_profile.get("personal", {}).pop("phone", None)
        profiles[lang] = public_profile

    out = PUBLIC_DATA / "profile.json"
    with open(out, "w", encoding="utf-8") as f:
        json.dump(profiles, f, ensure_ascii=False, indent=2)
    print(f"✓ Synced profile.json ({len(profiles['en'].get('experiences', []))} experiences)")


def sync_drilling():
    csv_path = VAULT_PORTFOLIO / "Rekapitulasi Data Sheet Drilling.csv"
    rows = []
    grand_total = {}
    with open(csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f, delimiter=";")
        for r in reader:
            client = (r.get("client") or "").strip()
            if client == "Grand Total":
                grand_total = {
                    "holes": int(r["Distinct Count of hole id"]),
                    "samples": int(r["Count of sample code"]),
                    "meters": float(r["Sum of sample length"]),
                    "avg_recovery": float(r["Average of recovery"].replace("%", "")),
                }
                continue
            rows.append(
                {
                    "client": anonymize_public_text(client),
                    "year": int(r["finish drill (Year)"]),
                    "spacing": int(r["space (m)"]),
                    "holes": int(r["Distinct Count of hole id"]),
                    "samples": int(r["Count of sample code"]),
                    "meters": float(r["Sum of sample length"]),
                    "recovery": float(r["Average of recovery"].replace("%", "")),
                }
            )

    by_year_map = {}
    by_spacing_map = {}
    for r in rows:
        y = r["year"]
        if y not in by_year_map:
            by_year_map[y] = {
                "year": y,
                "holes": 0,
                "samples": 0,
                "meters": 0.0,
                "weighted_rec": 0.0,
            }
        by_year_map[y]["holes"] += r["holes"]
        by_year_map[y]["samples"] += r["samples"]
        by_year_map[y]["meters"] = round(by_year_map[y]["meters"] + r["meters"], 2)
        by_year_map[y]["weighted_rec"] += r["recovery"] * r["meters"]

        sp = f"{r['spacing']}m"
        if sp not in by_spacing_map:
            by_spacing_map[sp] = {"spacing": sp, "holes": 0, "samples": 0, "meters": 0.0}
        by_spacing_map[sp]["holes"] += r["holes"]
        by_spacing_map[sp]["samples"] += r["samples"]
        by_spacing_map[sp]["meters"] = round(by_spacing_map[sp]["meters"] + r["meters"], 2)

    by_year = []
    for y in sorted(by_year_map.keys()):
        item = by_year_map[y]
        avg_rec = round(item["weighted_rec"] / item["meters"], 2) if item["meters"] else 0
        by_year.append(
            {
                "year": str(item["year"]),
                "holes": item["holes"],
                "samples": item["samples"],
                "meters": item["meters"],
                "recovery": avg_rec,
            }
        )

    payload = {
        "grand_total": grand_total,
        "by_year": by_year,
        "by_spacing": list(by_spacing_map.values()),
        "rows": rows,
    }
    out = PUBLIC_DATA / "drilling_stats.json"
    with open(out, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"✓ Synced drilling_stats.json ({len(rows)} rows, {grand_total.get('holes', 0)} holes)")


def parse_frontmatter(md_path: Path):
    text = md_path.read_text(encoding="utf-8")
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n", text, re.DOTALL)
    if not m:
        return None
    data = yaml.safe_load(m.group(1))
    return serialize_dates(data)


def sync_tracker():
    apps = []
    for folder_name, bucket in [("Aktif", "active"), ("Arsip", "archived")]:
        base = VAULT_PORTFOLIO / "Lamaran Kerja" / folder_name
        if not base.exists():
            continue
        for md_file in sorted(base.rglob("*.md")):
            fm = parse_frontmatter(md_file)
            if not fm or fm.get("type") != "Lamaran":
                continue
            apps.append(
                {
                    "id": md_file.stem,
                    "bucket": bucket,
                    "file_rel": str(md_file.relative_to(VAULT_PORTFOLIO / "Lamaran Kerja")),
                    "company": fm.get("company", ""),
                    "role": fm.get("role", ""),
                    "role_family": fm.get("role_family", "Other"),
                    "level": fm.get("level", "Unknown"),
                    "location": fm.get("location", ""),
                    "channel": fm.get("channel", ""),
                    "status": fm.get("status", "draft"),
                    "applied_date": fm.get("applied_date") or fm.get("date", ""),
                    "target_date": fm.get("target_date", ""),
                    "followup_date": fm.get("followup_date", ""),
                    "tags": fm.get("tags", []),
                }
            )

    private_payload = {
        "mode": "private",
        "synced_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "applications": apps,
    }
    PRIVATE_DATA.mkdir(parents=True, exist_ok=True)
    with open(PRIVATE_TRACKER, "w", encoding="utf-8") as f:
        json.dump(private_payload, f, ensure_ascii=False, indent=2)

    demo_apps = [
        {
            "id": "demo-1",
            "bucket": "active",
            "company": "Nickel Mining Corp A (Sample)",
            "role": "Database Senior Geologist",
            "category": "Database & Resource",
            "location": "Jakarta Head Office",
            "channel": "Job Portal",
            "status": "terkirim",
            "applied_date": "2026-12-19",
            "target_date": "",
            "followup_date": "2026-12-29",
            "tags": ["sql", "python", "powerbi"],
        },
        {
            "id": "demo-2",
            "bucket": "active",
            "company": "Mineral Operator B (Sample)",
            "role": "Data Analyst",
            "category": "Data & Reconciliation",
            "location": "North Konawe, SE Sulawesi",
            "channel": "Job Portal",
            "status": "terkirim",
            "applied_date": "2026-12-19",
            "target_date": "",
            "followup_date": "2026-12-29",
            "tags": ["excel", "reconciliation", "dax"],
        },
        {
            "id": "demo-3",
            "bucket": "active",
            "company": "Bauxite Group C (Sample)",
            "role": "Geology Database Supervisor",
            "category": "Database & Resource",
            "location": "Jakarta Head Office",
            "channel": "Direct Email",
            "status": "terjadwal",
            "applied_date": "2026-12-19",
            "target_date": "2026-12-21",
            "followup_date": "2026-12-29",
            "tags": ["database", "qaqc", "supervisor"],
        },
        {
            "id": "demo-4",
            "bucket": "active",
            "company": "Nickel Contractor D (Sample)",
            "role": "Site Manager / PJO",
            "category": "Eksplorasi & Operasi",
            "location": "South Konawe, SE Sulawesi",
            "channel": "Job Portal",
            "status": "terkirim",
            "applied_date": "2026-12-19",
            "target_date": "",
            "followup_date": "2026-12-29",
            "tags": ["pjo", "operations", "laterite"],
        },
        {
            "id": "demo-5",
            "bucket": "archived",
            "company": "Gold & Copper Producer E (Sample)",
            "role": "Resource Geologist",
            "category": "Database & Resource",
            "location": "Jakarta Head Office",
            "channel": "Career Portal",
            "status": "arsip",
            "applied_date": "2026-10-27",
            "target_date": "",
            "followup_date": "2026-11-04",
            "tags": ["leapfrog", "kcmi-jorc"],
        },
    ]
    demo_payload = {
        "mode": "demo",
        "synced_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "applications": demo_apps,
    }
    with open(PUBLIC_DATA / "tracker_demo.json", "w", encoding="utf-8") as f:
        json.dump(demo_payload, f, ensure_ascii=False, indent=2)

    print(f"✓ Synced private tracker ({len(apps)} real apps) outside public/ & tracker_demo.json ({len(demo_apps)} demo apps)")


def sync_assets():
    PUBLIC_CV.mkdir(parents=True, exist_ok=True)
    copies = [
        (VAULT_PORTFOLIO / "output" / "public" / "en" / "CV - Alan Afandi - Teknis.pdf", PUBLIC_CV / "CV-Alan-Afandi-Technical-EN.pdf"),
        (VAULT_PORTFOLIO / "output" / "public" / "en" / "CV - Alan Afandi - Minimalis.pdf", PUBLIC_CV / "CV-Alan-Afandi-Minimalist-EN.pdf"),
        (VAULT_PORTFOLIO / "output" / "public" / "en" / "CV - Alan Afandi - Klasik.pdf", PUBLIC_CV / "CV-Alan-Afandi-Classic-EN.pdf"),
        (VAULT_PORTFOLIO / "output" / "public" / "id" / "CV - Alan Afandi - Teknis.pdf", PUBLIC_CV / "CV-Alan-Afandi-Teknis-ID.pdf"),
        (VAULT_PORTFOLIO / "output" / "public" / "id" / "CV - Alan Afandi - Minimalis.pdf", PUBLIC_CV / "CV-Alan-Afandi-Minimalis-ID.pdf"),
        (VAULT_PORTFOLIO / "output" / "public" / "id" / "CV - Alan Afandi - Klasik.pdf", PUBLIC_CV / "CV-Alan-Afandi-Klasik-ID.pdf"),
        (VAULT_PORTFOLIO / "3.jpg", PROJECT_ROOT / "public" / "avatar.jpg"),
    ]
    copied = 0
    for src, dst in copies:
        if src.exists():
            shutil.copy2(src, dst)
            copied += 1
    print(f"✓ Copied {copied} PDF/image assets into public/")


def main():
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
    sync_profiles()
    sync_drilling()
    sync_tracker()
    sync_assets()


if __name__ == "__main__":
    main()
