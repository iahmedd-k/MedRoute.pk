"""Scrape publicly accessible medical/FCPS MCQs with verified answers using BeautifulSoup.

Stores results strictly in the isolated FCPS MCQ store:
- SQLite: MedRouteData/Data/mcq_bank_isolated/fcps_mcq_bank.db
- Per-specialty CSVs: MedRouteData/Data/mcq_bank_isolated/csv_templates/<specialty>.csv
"""

from __future__ import annotations

import csv
import hashlib
import json
import re
import sqlite3
import time
from collections import Counter
from pathlib import Path
from typing import Any

import requests
from bs4 import BeautifulSoup

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "fcps_mcq_bank.db"
CSV_DIR = BASE_DIR / "csv_templates"
SUMMARY_PATH = BASE_DIR / "scrape_summary.json"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

# Category -> (specialty_code, paper, topic_label, max_pages)
TARGETS: list[tuple[str, str, str, str, int]] = [
    ("https://pakmcqs.com/category/medical-mcqs/general-anatomy-mcqs", "FCPS1-SURG", "Paper I", "Anatomy", 10),
    ("https://pakmcqs.com/category/medical-mcqs/physiology-mcqs", "FCPS1-MED", "Paper I", "Physiology", 10),
    ("https://pakmcqs.com/category/medical-mcqs/pathology", "FCPS1-PATH", "Paper I", "Pathology", 10),
    ("https://pakmcqs.com/category/medical-mcqs/pharmacology", "FCPS1-ANES", "Paper I", "Pharmacology", 10),
    ("https://pakmcqs.com/category/medical-mcqs/microbiology", "FCPS1-PATH", "Paper I", "Microbiology", 10),
    ("https://pakmcqs.com/category/medical-mcqs/biochemistry", "FCPS1-MED", "Paper I", "Biochemistry", 10),
    ("https://pakmcqs.com/category/medical-mcqs/oral-anatomy", "FCPS1-DENT", "Paper II", "Oral Anatomy", 6),
    ("https://pakmcqs.com/category/medical-mcqs/oral-pathology-and-medicine", "FCPS1-DENT", "Paper II", "Oral Pathology & Medicine", 6),
    ("https://pakmcqs.com/category/medical-mcqs/oral-histology", "FCPS1-DENT", "Paper II", "Oral Histology", 6),
    ("https://pakmcqs.com/category/medical-mcqs/dental-materials", "FCPS1-DENT", "Paper II", "Dental Materials", 6),
]

OPTION_RE = re.compile(r"^([A-Ea-e])[\.\)\:]\s*(.+)$")

CSV_COLUMNS = [
    "mcq_id",
    "specialty_code",
    "paper",
    "topic",
    "question_stem",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "option_e",
    "correct_option",
    "explanation",
    "reference_source",
    "source_type",
    "rights_status",
    "medical_reviewer",
    "reviewed_at",
]


def make_mcq_id(url: str, stem: str) -> str:
    return hashlib.sha256(f"{url}|{stem}".encode("utf-8")).hexdigest()[:16]


def parse_article(article: Any, specialty_code: str, paper: str, topic: str) -> dict[str, Any] | None:
    title_a = article.select_one("h2.post-title a, .entry-title a")
    if not title_a:
        return None
    stem = " ".join(title_a.get_text(" ", strip=True).split())
    url = title_a.get("href", "").strip()
    if not stem or not url:
        return None

    excerpt_p = article.select_one(".excerpt p")
    if not excerpt_p:
        return None

    # Identify bolded correct answer(s)
    strong_texts = [
        " ".join(s.get_text(" ", strip=True).split())
        for s in excerpt_p.find_all(["strong", "b"])
        if s.get_text(strip=True)
    ]
    if len(strong_texts) != 1:
        # Skip ambiguous entries without a single clear bolded correct option
        return None

    # Split options by line breaks
    raw_html = str(excerpt_p)
    lines_soup = BeautifulSoup(re.sub(r"<br\s*/?>", "\n", raw_html, flags=re.I), "lxml")
    raw_lines = [
        " ".join(line.split())
        for line in lines_soup.get_text("\n").splitlines()
        if line.strip()
    ]

    options: dict[str, str] = {}
    for line in raw_lines:
        m = OPTION_RE.match(line)
        if m:
            letter = m.group(1).upper()
            val = m.group(2).strip()
            if val:
                options[letter] = val

    if not all(k in options for k in ("A", "B", "C", "D")):
        return None

    # Match bolded text to exact option letter for 100% accuracy
    bold_line = strong_texts[0]
    m_bold = OPTION_RE.match(bold_line)
    correct_letter: str | None = None
    if m_bold:
        cand = m_bold.group(1).upper()
        if cand in options and options[cand].lower() == m_bold.group(2).strip().lower():
            correct_letter = cand
    else:
        for k, v in options.items():
            if v.lower() == bold_line.lower():
                correct_letter = k
                break

    if not correct_letter:
        return None

    return {
        "mcq_id": make_mcq_id(url, stem),
        "specialty_code": specialty_code,
        "paper": paper,
        "topic": topic,
        "question_stem": stem,
        "option_a": options["A"],
        "option_b": options["B"],
        "option_c": options["C"],
        "option_d": options["D"],
        "option_e": options.get("E", ""),
        "correct_option": correct_letter,
        "explanation": f"Verified correct option from source: {options[correct_letter]}",
        "reference_source": url,
        "source_type": "Public web research",
        "rights_status": "pending_review",
        "medical_reviewer": "",
        "reviewed_at": "",
    }


def scrape_all() -> None:
    session = requests.Session()
    session.headers.update(HEADERS)

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    inserted_by_spec: Counter[str] = Counter()
    inserted_by_topic: Counter[str] = Counter()
    skipped_cards = 0
    pages_fetched = 0

    for base_url, spec_code, paper, topic, max_pages in TARGETS:
        print(f"=== {spec_code} | {topic} ({base_url}) ===")
        for page in range(1, max_pages + 1):
            page_url = base_url if page == 1 else f"{base_url}/page/{page}"
            try:
                resp = session.get(page_url, timeout=12)
                if resp.status_code == 404:
                    break
                resp.raise_for_status()
            except Exception as exc:
                print(f"  [WARN] {page_url}: {exc}")
                break

            pages_fetched += 1
            soup = BeautifulSoup(resp.text, "lxml")
            articles = soup.select("article")
            if not articles:
                break

            page_hits = 0
            for art in articles:
                row = parse_article(art, spec_code, paper, topic)
                if not row:
                    skipped_cards += 1
                    continue

                cur.execute(
                    """
                    INSERT OR IGNORE INTO mcqs (
                        mcq_id, specialty_code, paper, topic, question_stem,
                        option_a, option_b, option_c, option_d, option_e,
                        correct_option, explanation, reference_source,
                        source_type, rights_status, medical_reviewer, reviewed_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        row["mcq_id"],
                        row["specialty_code"],
                        row["paper"],
                        row["topic"],
                        row["question_stem"],
                        row["option_a"],
                        row["option_b"],
                        row["option_c"],
                        row["option_d"],
                        row["option_e"] or None,
                        row["correct_option"],
                        row["explanation"],
                        row["reference_source"],
                        row["source_type"],
                        row["rights_status"],
                        row["medical_reviewer"] or None,
                        row["reviewed_at"] or None,
                    ),
                )
                if cur.rowcount > 0:
                    inserted_by_spec[spec_code] += 1
                    inserted_by_topic[topic] += 1
                    page_hits += 1

            conn.commit()
            print(f"  Page {page}: +{page_hits} MCQs")
            time.sleep(0.25)

    # Export isolated per-specialty CSV files from SQLite so CSV and DB stay 100% in sync
    CSV_DIR.mkdir(parents=True, exist_ok=True)
    spec_rows = cur.execute("SELECT specialty_code FROM specialties").fetchall()
    csv_counts: dict[str, int] = {}
    for (spec_code,) in spec_rows:
        rows = cur.execute(
            f"SELECT {', '.join(CSV_COLUMNS)} FROM mcqs WHERE specialty_code = ? ORDER BY topic, mcq_id",
            (spec_code,),
        ).fetchall()
        csv_path = CSV_DIR / f"{spec_code.lower()}.csv"
        with csv_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(CSV_COLUMNS)
            for r in rows:
                writer.writerow(["" if v is None else v for v in r])
        csv_counts[spec_code] = len(rows)

    total_mcqs = cur.execute("SELECT COUNT(*) FROM mcqs").fetchone()[0]
    conn.close()

    summary = {
        "pages_fetched": pages_fetched,
        "total_mcqs_in_db": total_mcqs,
        "newly_inserted_this_run": sum(inserted_by_spec.values()),
        "skipped_ambiguous_cards": skipped_cards,
        "by_specialty": csv_counts,
        "newly_inserted_by_topic": dict(inserted_by_topic),
    }
    SUMMARY_PATH.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("\n=== SUMMARY ===")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    scrape_all()
