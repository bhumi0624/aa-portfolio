#!/usr/bin/env python3
"""
Two-way Obsidian Vault Bridge for Alan Career Dashboard (localhost dev only).
Supports `add` and `update` actions from stdin JSON:
- Creates/updates Markdown application notes in `/home/alan/Obsidian-Notes/01 - Umum/CV & Portofolio/Lamaran Kerja/`
- Keeps `Index - Daftar Lamaran Kerja.md` synchronized
- Regenerates `.local-data/tracker_private.json` via `sync_from_vault.sync_tracker()`
"""

import datetime
import json
import re
import shutil
import sys
from pathlib import Path

import yaml

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
import sync_from_vault  # noqa: E402

VAULT_PORTFOLIO = sync_from_vault.VAULT_PORTFOLIO
LAMARAN_DIR = VAULT_PORTFOLIO / "Lamaran Kerja"
INDEX_PATH = LAMARAN_DIR / "Index - Daftar Lamaran Kerja.md"
PUBLIC_DATA = sync_from_vault.PUBLIC_DATA
PRIVATE_TRACKER = sync_from_vault.PRIVATE_TRACKER

STATUS_DISPLAY = {
    "siap-kirim": "🟡 Siap Kirim",
    "terjadwal": "📅 Terjadwal",
    "terkirim": "🟢 Terkirim",
    "interview": "🟣 Interview",
    "offer": "🏆 Offer",
    "arsip": "📦 Arsip",
}

VALID_STATUSES = set(STATUS_DISPLAY.keys())


def sanitize_filename(text: str) -> str:
    cleaned = re.sub(r'[\\/:*?"<>|]+', "-", (text or "").strip())
    return re.sub(r"\s+", " ", cleaned).strip(" .")


def slug_tag(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")


def format_short_date(date_str: str) -> str:
    if not date_str:
        return ""
    months = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"]
    try:
        d = datetime.date.fromisoformat(str(date_str)[:10])
        return f"{d.day} {months[d.month]}"
    except ValueError:
        return str(date_str)


def format_index_status(status: str, applied_date: str = "", target_date: str = "") -> str:
    base = STATUS_DISPLAY.get(status, status)
    if status == "terkirim" and applied_date:
        return f"{base} ({format_short_date(applied_date)})"
    if status == "terjadwal" and target_date:
        return f"{base} ({format_short_date(target_date)})"
    return base


def parse_note(md_path: Path):
    text = md_path.read_text(encoding="utf-8")
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", text, re.DOTALL)
    if not m:
        raise ValueError(f"Missing YAML frontmatter in {md_path}")
    fm = yaml.safe_load(m.group(1)) or {}
    body = m.group(2)
    return fm, body


def dump_note(fm: dict, body: str) -> str:
    fm_clean = sync_from_vault.serialize_dates(fm)
    preferred = [
        "title", "date", "target_date", "company", "role", "role_family", "level",
        "location", "channel", "applied_date", "followup_date", "tags", "status", "type", "updated"
    ]
    ordered = {}
    for k in preferred:
        if k in fm_clean and fm_clean[k] not in (None, ""):
            ordered[k] = fm_clean[k]
    for k, v in fm_clean.items():
        if k not in ordered and v not in (None, ""):
            ordered[k] = v

    lines = ["---"]
    for k, v in ordered.items():
        if k == "tags" and isinstance(v, list):
            lines.append(f"tags: [{', '.join(str(x) for x in v)}]")
        elif k in ("date", "target_date", "applied_date", "followup_date", "updated"):
            lines.append(f"{k}: {v}")
        elif k in ("status", "type"):
            lines.append(f"{k}: {v}")
        else:
            escaped = str(v).replace('"', '\\"')
            lines.append(f'{k}: "{escaped}"')
    lines.append("---")
    return "\n".join(lines) + "\n" + body.lstrip("\n")


def update_index_md(stem: str, fm: dict, is_archived: bool):
    if not INDEX_PATH.exists():
        return
    text = INDEX_PATH.read_text(encoding="utf-8")
    lines = text.splitlines()

    company = fm.get("company", "")
    role = fm.get("role", "")
    role_family = fm.get("role_family", "Other")
    level = fm.get("level", "Unknown")
    location = fm.get("location", "-")
    status = fm.get("status", "siap-kirim")
    applied_date = str(fm.get("applied_date") or fm.get("date") or "")
    target_date = str(fm.get("target_date") or "")
    followup_date = str(fm.get("followup_date") or "-")
    wiki = f"[[{stem}]]"

    status_cell = format_index_status(status, applied_date, target_date)
    active_row = f"| **{company}** | {role} | {role_family} | {level} | {location} | {status_cell} | {followup_date or '-'} | {wiki} |"
    archive_row = f"| **{company}** | {role} | {role_family} | {level} | {location} | {applied_date or '-'} | {wiki} |"

    new_lines = []
    for line in lines:
        if wiki in line and (line.strip().startswith("|") or line.strip().startswith("- ")):
            continue
        new_lines.append(line)

    out_lines = []
    inserted_table = False
    in_sec1 = False
    in_sec2 = False
    target_sec = "sec2" if is_archived else "sec1"

    i = 0
    while i < len(new_lines):
        line = new_lines[i]
        if line.startswith("## 1."):
            in_sec1, in_sec2 = True, False
        elif line.startswith("## 2."):
            in_sec1, in_sec2 = False, True
        elif line.startswith("## 3."):
            in_sec1, in_sec2 = False, False

        out_lines.append(line)

        if not inserted_table:
            if target_sec == "sec1" and in_sec1 and line.strip().startswith("| :---"):
                j = i + 1
                while j < len(new_lines) and new_lines[j].strip().startswith("|"):
                    out_lines.append(new_lines[j])
                    j += 1
                out_lines.append(active_row)
                inserted_table = True
                i = j
                continue
            if target_sec == "sec2" and in_sec2 and line.strip().startswith("| :---"):
                j = i + 1
                while j < len(new_lines) and new_lines[j].strip().startswith("|"):
                    out_lines.append(new_lines[j])
                    j += 1
                out_lines.append(archive_row)
                inserted_table = True
                i = j
                continue
        i += 1

    heading_prefix = "### B." if role_family in {"Exploration", "Operations"} else "### A."

    tag_label = "Arsip" if is_archived else f"Aktif — {status_cell}"
    bullet_line = f"- {wiki} *({tag_label})*"

    final_lines = []
    inserted_cat = False
    for line in out_lines:
        final_lines.append(line)
        if not inserted_cat and line.startswith(heading_prefix):
            final_lines.append(bullet_line)
            inserted_cat = True

    INDEX_PATH.write_text("\n".join(final_lines) + "\n", encoding="utf-8")


def add_application(payload: dict):
    company = (payload.get("company") or "").strip()
    role = (payload.get("role") or "").strip()
    if not company or not role:
        raise ValueError("Company dan Role wajib diisi.")

    today = datetime.date.today().isoformat()
    role_family = (payload.get("role_family") or "Other").strip()
    level = (payload.get("level") or "Unknown").strip()
    location = (payload.get("location") or "-").strip()
    channel = (payload.get("channel") or "Jobstreet").strip()
    status = (payload.get("status") or "siap-kirim").strip()
    if status not in VALID_STATUSES:
        status = "siap-kirim"

    applied_date = (payload.get("applied_date") or "").strip()
    target_date = (payload.get("target_date") or "").strip()
    followup_date = (payload.get("followup_date") or "").strip()
    job_url = (payload.get("job_url") or "").strip()
    notes = (payload.get("notes") or "").strip()

    if status == "terkirim" and not applied_date:
        applied_date = today
    if not followup_date and applied_date:
        try:
            d = datetime.date.fromisoformat(applied_date) + datetime.timedelta(days=10)
            followup_date = d.isoformat()
        except ValueError:
            pass

    is_archived = status == "arsip"
    bucket_dir = LAMARAN_DIR / ("Arsip" if is_archived else "Aktif")

    safe_company = sanitize_filename(company)
    safe_role = sanitize_filename(role)
    folder = bucket_dir / f"{safe_company} - {safe_role}"
    folder.mkdir(parents=True, exist_ok=True)

    stem = f"Lamaran - {safe_company} ({safe_role})"
    md_path = folder / f"{stem}.md"
    if md_path.exists():
        raise ValueError(f"Catatan lamaran '{stem}.md' sudah ada di vault.")

    tags = ["lamaran-kerja", "tracker", slug_tag(company), slug_tag(role)]
    if "jobstreet" in channel.lower():
        tags.append("jobstreet")
    if is_archived:
        tags.append("arsip")
    tags = [t for t in tags if t]

    fm = {
        "title": f"Lamaran Kerja: {role} - {company}",
        "date": today,
        "company": company,
        "role": role,
        "role_family": role_family,
        "level": level,
        "location": location,
        "channel": channel,
        "tags": tags,
        "status": status,
        "type": "Lamaran",
    }
    if applied_date:
        fm["applied_date"] = applied_date
    if target_date:
        fm["target_date"] = target_date
    if followup_date:
        fm["followup_date"] = followup_date

    status_label = format_index_status(status, applied_date, target_date)
    url_line = f"**Link Lowongan:** {job_url}  \n" if job_url else ""
    notes_block = notes if notes else "_Catatan ditambahkan dari Career Dashboard._"

    body = f"""# Lamaran Kerja: {role} — {company}
**Pelamar:** Alan Afandi, S.T.  
**Posisi:** {role}  
**Perusahaan:** {company}  
**Lokasi Penempatan:** {location}  
**Status Lamaran:** {status_label}  
**Kanal Pendaftaran:** {channel}  
{url_line}**Target Follow-Up:** {followup_date or '-'}  
**Tautan Terkait:** [[Index - Daftar Lamaran Kerja]], [[Panduan & Checklist Mencari Pekerjaan]]

---

## 1. Catatan & Strategi Lamaran

{notes_block}

---

## 2. Checklist Pelaksanaan Lamaran

- [{"x" if status in ("terkirim", "interview", "offer", "arsip") else " "}] Kirim lamaran melalui {channel}
- [{"x" if status in ("interview", "offer") else " "}] Follow-up progres rekrutmen ({followup_date or 'TBD'})
"""

    md_path.write_text(dump_note(fm, body), encoding="utf-8")
    update_index_md(stem, fm, is_archived=is_archived)
    sync_from_vault.sync_tracker()

    priv = json.loads(PRIVATE_TRACKER.read_text(encoding="utf-8"))
    return {"ok": True, "created": stem, "tracker": priv}


def find_note_by_id(note_id: str) -> Path:
    for folder_name in ("Aktif", "Arsip"):
        base = LAMARAN_DIR / folder_name
        if not base.exists():
            continue
        for md_file in base.rglob("*.md"):
            if md_file.stem == note_id:
                return md_file
    raise FileNotFoundError(f"Catatan lamaran '{note_id}' tidak ditemukan.")


def update_application(payload: dict):
    note_id = (payload.get("id") or "").strip()
    if not note_id:
        raise ValueError("ID lamaran wajib diisi.")

    md_path = find_note_by_id(note_id)
    fm, body = parse_note(md_path)
    today = datetime.date.today().isoformat()

    new_status = (payload.get("status") or fm.get("status") or "siap-kirim").strip()
    if new_status not in VALID_STATUSES:
        raise ValueError(f"Status tidak valid: {new_status}")

    fm["status"] = new_status
    fm["updated"] = today

    for key in ("applied_date", "target_date", "followup_date", "channel", "location", "role_family", "level"):
        if key in payload:
            val = (payload.get(key) or "").strip()
            if val:
                fm[key] = val
            elif key in fm:
                del fm[key]

    if new_status == "terkirim" and not fm.get("applied_date"):
        fm["applied_date"] = today

    applied_date = str(fm.get("applied_date") or "")
    target_date = str(fm.get("target_date") or "")
    status_label = format_index_status(new_status, applied_date, target_date)

    if "**Status Lamaran:**" in body:
        body = re.sub(
            r"^\*\*Status Lamaran:\*\*.*$",
            f"**Status Lamaran:** {status_label}  ",
            body,
            count=1,
            flags=re.MULTILINE,
        )

    is_archived = new_status == "arsip"
    tags = fm.get("tags") or []
    if not isinstance(tags, list):
        tags = [str(tags)]
    if is_archived and "arsip" not in tags:
        tags.append("arsip")
    elif not is_archived and "arsip" in tags:
        tags = [t for t in tags if t != "arsip"]
    fm["tags"] = tags

    md_path.write_text(dump_note(fm, body), encoding="utf-8")

    currently_in_archive = "Arsip" in md_path.relative_to(LAMARAN_DIR).parts
    if is_archived and not currently_in_archive:
        target_folder = LAMARAN_DIR / "Arsip" / md_path.parent.name
        if not target_folder.exists():
            shutil.move(str(md_path.parent), str(target_folder))
    elif not is_archived and currently_in_archive:
        target_folder = LAMARAN_DIR / "Aktif" / md_path.parent.name
        if not target_folder.exists():
            shutil.move(str(md_path.parent), str(target_folder))

    update_index_md(md_path.stem, fm, is_archived=is_archived)
    sync_from_vault.sync_tracker()

    priv = json.loads(PRIVATE_TRACKER.read_text(encoding="utf-8"))
    return {"ok": True, "updated": md_path.stem, "tracker": priv}


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Missing action (add|update|read)"}))
        sys.exit(1)

    action = sys.argv[1]
    raw = sys.stdin.read()
    payload = json.loads(raw) if raw.strip() else {}

    try:
        if action == "add":
            res = add_application(payload)
        elif action == "update":
            res = update_application(payload)
        elif action == "read":
            if not PRIVATE_TRACKER.exists():
                sync_from_vault.sync_tracker()
            res = json.loads(PRIVATE_TRACKER.read_text(encoding="utf-8"))
        else:
            raise ValueError(f"Unknown action: {action}")
        print(json.dumps(res, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(1)


if __name__ == "__main__":
    main()
