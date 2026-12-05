"""Build a centralized, searchable MedicalTrack (medicaltrack.me) knowledge store from all scraped sites."""

from __future__ import annotations

import hashlib
import json
import sqlite3
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent
SCRAPED_DIR = DATA_DIR / "scraped_data"
OUT_DIR = DATA_DIR / "centralized_data"

# Governance classification aligned with PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx
DOMAIN_METADATA: dict[str, dict[str, Any]] = {
    "cpsp.edu.pk": {
        "name": "College of Physicians and Surgeons Pakistan (CPSP)",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["PK-FCPS-1", "PK-FCPS-2", "PK-IMM", "PK-MCPS"],
        "reddit_notes": "Primary authority for FCPS/MCPS/IMM; referenced on r/FCPS_Pk for exam dates, guidelines, and notifications.",
    },
    "pmdc.pk": {
        "name": "Pakistan Medical and Dental Council (PMDC)",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["PK-MBBS-PROF", "PK-BDS-PROF", "PK-NRE"],
        "reddit_notes": "Statutory regulator; discussed on r/Pakmedschool for MBBS curriculum, college recognition, and NRE.",
    },
    "uhs.edu.pk": {
        "name": "University of Health Sciences (UHS) Lahore",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["PK-MBBS-PROF", "PK-BDS-PROF", "PK-UHS-MDMS"],
        "reddit_notes": "Major Punjab affiliating university; students track modular proff exams and MD/MS admissions.",
    },
    "uhs_downloads": {
        "name": "University of Health Sciences (UHS) - Official Syllabi, OSPE & Regulations",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["PK-MBBS-PROF", "PK-BDS-PROF", "PK-UHS-MDMS"],
        "reddit_notes": "Official UHS MBBS OSPE guides, prof syllabi, MD/MS/MPhil/Diploma curricula.",
    },
    "medicosrepublic.com": {
        "name": "Medicos Republic",
        "source_type": "Trusted secondary reference",
        "student_label": "General guidance",
        "default_exams": ["PK-MBBS-PROF", "PK-FCPS-1", "INT-PLAB"],
        "reddit_notes": "Popular Pakistani medical blog for MBBS viva questions, past papers, FCPS, and PLAB guides.",
    },
    "nreprep.com": {
        "name": "NREPrep",
        "source_type": "Trusted secondary reference",
        "student_label": "General guidance",
        "default_exams": ["PK-NRE"],
        "reddit_notes": "NRE mock exams and Angoff-method practice tests for PMDC NRE candidates.",
    },
    "numspak.edu.pk": {
        "name": "National University of Medical Sciences (NUMS)",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["PK-NRE", "PK-MBBS-PROF", "PK-NUMS-PG"],
        "reddit_notes": "Conducts NRE and oversees NUMS MBBS/BDS and PG programmes.",
    },
    "prp.phf.gop.pk": {
        "name": "Punjab Residency Program (PRP)",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["PK-PRP-MERIT"],
        "reddit_notes": "Centralized induction portal for Punjab PG trainees; heavily discussed on r/FCPS_Pk for merit policy.",
    },
    "usmle.org": {
        "name": "United States Medical Licensing Examination (USMLE)",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["INT-USMLE-1", "INT-USMLE-2CK", "INT-USMLE-3"],
        "reddit_notes": "Official blueprint, eligibility, and scoring rules used by Pakistani IMGs on r/step1 and r/Pakmedschool.",
    },
    "gmc-uk.org": {
        "name": "General Medical Council (GMC) - PLAB",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["INT-PLAB"],
        "reddit_notes": "Official PLAB 1 & PLAB 2 blueprint and UK registration rules discussed on r/PLABprep.",
    },
    "mrcpuk.org": {
        "name": "MRCP(UK) Federation",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["INT-MRCPUK"],
        "reddit_notes": "Official regulations, dates, and format for Part 1, Part 2 Written, and PACES.",
    },
    "amc.org.au": {
        "name": "Australian Medical Council (AMC)",
        "source_type": "Official primary",
        "student_label": "Official source",
        "default_exams": ["INT-AMC"],
        "reddit_notes": "Official CAT MCQ and Clinical assessment standard pathway for IMGs.",
    },
    "fcpsworld.com": {
        "name": "FcpsWorld",
        "source_type": "Trusted secondary reference",
        "student_label": "General guidance",
        "default_exams": ["PK-FCPS-1", "PK-FCPS-2", "PK-PRP-MERIT"],
        "reddit_notes": "Popular Pakistani FCPS guide site for syllabus maps, CIP merit calculator, and application walkthroughs.",
    },
    "pakmedicine.co.uk": {
        "name": "PakMedicine",
        "source_type": "Trusted secondary reference",
        "student_label": "General guidance",
        "default_exams": ["PK-MBBS-PROF"],
        "reddit_notes": "UHS-aligned MBBS modular study guides, block breakdowns, and OSPE/viva tips.",
    },
    "teachmeanatomy.info": {
        "name": "TeachMeAnatomy",
        "source_type": "Trusted secondary reference",
        "student_label": "General guidance",
        "default_exams": ["PK-MBBS-PROF", "PK-FCPS-1", "ANATOMY-GUIDE"],
        "reddit_notes": "Widely recommended free regional anatomy & clinical correlation reference.",
    },
}

# Domains in scraped_data that are not part of MedicalTrack
EXCLUDED_DOMAINS = {"ahmedkhandev.tech"}


def classify_exam_tags(url: str, title: str, text: str, default_exams: list[str]) -> list[str]:
    """Assign exam/pathway tags based on URL, title, and text snippet."""
    haystack = f"{url} {title} {text[:1500]}".lower()
    tags: set[str] = set()

    rules = [
        ("PK-FCPS-1", ["fcps-1", "fcps-i", "fcps part 1", "fcps part-1", "fcps1"]),
        ("PK-FCPS-2", ["fcps-2", "fcps-ii", "fcps part 2", "fcps part-2"]),
        ("PK-IMM", ["intermediate module", " imm ", "/imm"]),
        ("PK-MCPS", ["mcps"]),
        ("PK-NRE", ["nre", "national registration examination"]),
        ("PK-MBBS-PROF", ["mbbs", "uhs", "1st year", "2nd year", "3rd year", "4th year", "final year", "ospe"]),
        ("PK-BDS-PROF", ["bds", "dental"]),
        ("PK-UHS-MDMS", ["md/ms", "mds", "jcat"]),
        ("PK-PRP-MERIT", ["prp", "cip", "punjab residency", "merit calculator"]),
        ("INT-USMLE-1", ["step 1", "step-1", "usmle"]),
        ("INT-USMLE-2CK", ["step 2", "step-2"]),
        ("INT-USMLE-3", ["step 3", "step-3"]),
        ("INT-PLAB", ["plab", "gmc"]),
        ("INT-MRCPUK", ["mrcp", "paces"]),
        ("INT-AMC", ["amc", "cat mcq"]),
        ("ANATOMY-GUIDE", ["anatomy", "osteology", "neuroanatomy", "embryology"]),
    ]

    for tag, keywords in rules:
        if any(kw in haystack for kw in keywords):
            tags.add(tag)

    if not tags:
        tags.update(default_exams)

    return sorted(tags)


def make_doc_id(domain: str, url: str, kind: str) -> str:
    return hashlib.sha256(f"{domain}|{kind}|{url}".encode("utf-8")).hexdigest()[:16]


def read_text_safe(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8", errors="replace").strip()
    except OSError:
        return ""


def build() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    jsonl_path = OUT_DIR / "documents.jsonl"
    db_path = OUT_DIR / "medicaltrack_central.db"
    registry_path = OUT_DIR / "sources_registry.json"
    summary_path = OUT_DIR / "summary_report.json"

    if db_path.exists():
        db_path.unlink()

    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE sources (
            domain TEXT PRIMARY KEY,
            name TEXT,
            source_type TEXT,
            student_label TEXT,
            default_exams TEXT,
            reddit_notes TEXT,
            pages_crawled INTEGER,
            pdfs_downloaded INTEGER,
            docs_downloaded INTEGER,
            text_extracted_files INTEGER,
            errors INTEGER,
            scraped_at TEXT
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE documents (
            doc_id TEXT PRIMARY KEY,
            domain TEXT,
            source_type TEXT,
            student_label TEXT,
            exam_tags TEXT,
            content_kind TEXT,
            url TEXT,
            title TEXT,
            description TEXT,
            word_count INTEGER,
            text_path TEXT,
            markdown_path TEXT,
            raw_file_path TEXT,
            fetched_at TEXT,
            text_preview TEXT
        )
        """
    )
    cur.execute(
        """
        CREATE VIRTUAL TABLE documents_fts USING fts5(
            doc_id UNINDEXED,
            domain,
            source_type,
            exam_tags,
            title,
            description,
            text_content
        )
        """
    )

    sources_registry: list[dict[str, Any]] = []
    domain_counts: Counter[str] = Counter()
    tag_counts: Counter[str] = Counter()
    source_type_counts: Counter[str] = Counter()
    total_words = 0
    total_docs = 0

    with jsonl_path.open("w", encoding="utf-8") as out_f:
        for site_dir in sorted(SCRAPED_DIR.iterdir()):
            if not site_dir.is_dir():
                continue
            domain = site_dir.name
            if domain in EXCLUDED_DOMAINS:
                continue

            meta = DOMAIN_METADATA.get(
                domain,
                {
                    "name": domain,
                    "source_type": "Unverified",
                    "student_label": "Not verified",
                    "default_exams": ["GENERAL"],
                    "reddit_notes": "",
                },
            )

            manifest_file = site_dir / "manifest.json"
            manifest = {}
            if manifest_file.exists():
                manifest = json.loads(read_text_safe(manifest_file) or "{}")

            stats = manifest.get("stats", {})
            scraped_at = manifest.get("finished_at") or manifest.get("started_at") or ""

            sources_registry.append(
                {
                    "domain": domain,
                    **meta,
                    "stats": stats,
                    "scraped_at": scraped_at,
                }
            )
            cur.execute(
                """
                INSERT OR REPLACE INTO sources VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    domain,
                    meta["name"],
                    meta["source_type"],
                    meta["student_label"],
                    json.dumps(meta["default_exams"]),
                    meta["reddit_notes"],
                    stats.get("pages_crawled", 0),
                    stats.get("pdfs_downloaded", 0),
                    stats.get("docs_downloaded", 0),
                    stats.get("text_extracted_files", 0),
                    stats.get("errors", 0),
                    scraped_at,
                ),
            )

            # 1. Ingest HTML pages
            pages_jsonl = site_dir / "pages.jsonl"
            if pages_jsonl.exists():
                for line in read_text_safe(pages_jsonl).splitlines():
                    if not line.strip():
                        continue
                    rec = json.loads(line)
                    rel_txt = rec.get("text_path")
                    rel_md = rec.get("markdown_path")
                    txt_content = read_text_safe(site_dir / rel_txt) if rel_txt else ""
                    title = rec.get("title") or ""
                    desc = rec.get("description") or ""
                    url = rec.get("url") or ""
                    tags = classify_exam_tags(url, title, txt_content, meta["default_exams"])
                    wc = rec.get("word_count") or len(txt_content.split())
                    doc_id = make_doc_id(domain, url, "webpage")

                    doc_record = {
                        "doc_id": doc_id,
                        "domain": domain,
                        "source_type": meta["source_type"],
                        "student_label": meta["student_label"],
                        "exam_tags": tags,
                        "content_kind": "webpage",
                        "url": url,
                        "title": title,
                        "description": desc,
                        "word_count": wc,
                        "text_path": f"{domain}/{rel_txt}".replace("\\", "/") if rel_txt else None,
                        "markdown_path": f"{domain}/{rel_md}".replace("\\", "/") if rel_md else None,
                        "raw_file_path": None,
                        "fetched_at": rec.get("fetched_at"),
                        "text_preview": txt_content[:500],
                    }
                    out_f.write(json.dumps(doc_record, ensure_ascii=False) + "\n")
                    cur.execute(
                        "INSERT OR REPLACE INTO documents VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        (
                            doc_id,
                            domain,
                            meta["source_type"],
                            meta["student_label"],
                            json.dumps(tags),
                            "webpage",
                            url,
                            title,
                            desc,
                            wc,
                            doc_record["text_path"],
                            doc_record["markdown_path"],
                            None,
                            rec.get("fetched_at"),
                            doc_record["text_preview"],
                        ),
                    )
                    cur.execute(
                        "INSERT INTO documents_fts VALUES (?, ?, ?, ?, ?, ?, ?)",
                        (doc_id, domain, meta["source_type"], " ".join(tags), title, desc, txt_content),
                    )

                    total_docs += 1
                    total_words += wc
                    domain_counts[domain] += 1
                    source_type_counts[meta["source_type"]] += 1
                    for t in tags:
                        tag_counts[t] += 1

            # 2. Ingest extracted PDFs & Docs
            files_jsonl = site_dir / "files.jsonl"
            if files_jsonl.exists():
                for line in read_text_safe(files_jsonl).splitlines():
                    if not line.strip():
                        continue
                    rec = json.loads(line)
                    rel_saved = rec.get("saved_path")
                    rel_txt = rec.get("extracted_text_path")
                    if not rel_saved:
                        continue
                    ctype = (rec.get("content_type") or "").lower()
                    if "image/" in ctype:
                        continue
                    kind = "pdf" if "pdf" in ctype or str(rel_saved).lower().endswith(".pdf") else "doc"
                    txt_content = read_text_safe(site_dir / rel_txt) if rel_txt else ""
                    url = rec.get("url") or ""
                    title = Path(rel_saved).name
                    tags = classify_exam_tags(url, title, txt_content, meta["default_exams"])
                    wc = len(txt_content.split()) if txt_content else 0
                    doc_id = make_doc_id(domain, url, kind)

                    doc_record = {
                        "doc_id": doc_id,
                        "domain": domain,
                        "source_type": meta["source_type"],
                        "student_label": meta["student_label"],
                        "exam_tags": tags,
                        "content_kind": kind,
                        "url": url,
                        "title": title,
                        "description": f"Downloaded {kind.upper()} ({rec.get('size_bytes', 0)} bytes)",
                        "word_count": wc,
                        "text_path": f"{domain}/{rel_txt}".replace("\\", "/") if rel_txt else None,
                        "markdown_path": None,
                        "raw_file_path": f"{domain}/{rel_saved}".replace("\\", "/"),
                        "fetched_at": rec.get("fetched_at"),
                        "text_preview": txt_content[:500],
                    }
                    out_f.write(json.dumps(doc_record, ensure_ascii=False) + "\n")
                    cur.execute(
                        "INSERT OR REPLACE INTO documents VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        (
                            doc_id,
                            domain,
                            meta["source_type"],
                            meta["student_label"],
                            json.dumps(tags),
                            kind,
                            url,
                            title,
                            doc_record["description"],
                            wc,
                            doc_record["text_path"],
                            None,
                            doc_record["raw_file_path"],
                            rec.get("fetched_at"),
                            doc_record["text_preview"],
                        ),
                    )
                    cur.execute(
                        "INSERT INTO documents_fts VALUES (?, ?, ?, ?, ?, ?, ?)",
                        (doc_id, domain, meta["source_type"], " ".join(tags), title, doc_record["description"], txt_content),
                    )

                    total_docs += 1
                    total_words += wc
                    domain_counts[domain] += 1
                    source_type_counts[meta["source_type"]] += 1
                    for t in tags:
                        tag_counts[t] += 1

    conn.commit()
    conn.close()

    registry_path.write_text(json.dumps(sources_registry, indent=2, ensure_ascii=False), encoding="utf-8")

    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "total_sources": len(sources_registry),
        "total_documents": total_docs,
        "total_words": total_words,
        "by_source_type": dict(source_type_counts),
        "by_domain": dict(domain_counts),
        "by_exam_tag": dict(tag_counts.most_common()),
        "outputs": {
            "documents_jsonl": str(jsonl_path),
            "sqlite_fts_db": str(db_path),
            "sources_registry": str(registry_path),
        },
    }
    summary_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    build()
