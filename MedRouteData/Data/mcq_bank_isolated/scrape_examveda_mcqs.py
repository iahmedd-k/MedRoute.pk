"""Scrape ExamVeda medical, anatomy, physiology, pathology, pharmacology, and community medicine MCQs.

Uses ExamVeda's deterministic HTML attributes (`data-correct-answer`, `.question-option`, `.question-solution`)
and stores all results in the isolated FCPS MCQ store (`fcps_mcq_bank.db` + `csv_templates/*.csv`).
"""

from __future__ import annotations

import csv
import hashlib
import json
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
SUMMARY_PATH = BASE_DIR / "examveda_scrape_summary.json"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

NUM_TO_LETTER = {"1": "A", "2": "B", "3": "C", "4": "D", "5": "E"}

# (url, specialty_code, paper, topic, max_pages)
TARGETS: list[tuple[str, str, str, str, int]] = [
    ("https://www.examveda.com/pharmacy/practice-mcq-question-on-pharmacology-and-toxicology/", "FCPS1-ANES", "Paper I", "Pharmacology & Toxicology", 10),
    ("https://www.examveda.com/pharmacy/practice-mcq-question-on-hospital-and-clinical-pharmacy/", "FCPS1-ANES", "Paper I", "Clinical Pharmacology", 8),
    ("https://www.examveda.com/pharmacy/practice-mcq-question-on-health-education-and-community-pharmacy/", "FCPS1-CM", "Paper I", "Community Medicine", 10),
    ("https://www.examveda.com/pharmacy/practice-mcq-question-on-human-anatomy-and-physiology/", "FCPS1-SURG", "Paper I", "Anatomy & Physiology", 10),
    ("https://www.examveda.com/pharmacy/practice-mcq-question-on-biochemistry-and-clinical-pathology/", "FCPS1-PATH", "Paper I", "Biochemistry & Clinical Pathology", 10),
    ("https://www.examveda.com/biology-gk-chapter-wise/practice-mcq-question-on-human-anatomy-and-physiology/", "FCPS1-MED", "Paper I", "Human Anatomy & Physiology", 10),
    ("https://www.examveda.com/biology-gk-chapter-wise/practice-mcq-question-on-human-diseases/", "FCPS1-MED", "Paper I", "Human Diseases", 10),
    ("https://www.examveda.com/biology-gk-chapter-wise/practice-mcq-question-on-microbiology/", "FCPS1-PATH", "Paper I", "Microbiology", 10),
    ("https://www.examveda.com/biology-gk-chapter-wise/practice-mcq-question-on-cell-biology/", "FCPS1-PATH", "Paper I", "Cell Biology", 8),
]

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


def make_mcq_id(source_url: str, stem: str) -> str:
    return hashlib.sha256(f"examveda|{source_url}|{stem}".encode("utf-8")).hexdigest()[:16]


def parse_question_box(box: Any, page_url: str, specialty_code: str, paper: str, topic: str) -> dict[str, Any] | None:
    correct_num = str(box.get("data-correct-answer", "")).strip()
    correct_letter = NUM_TO_LETTER.get(correct_num)
    if not correct_letter:
        return None

    q_text_el = box.select_one(".question-text")
    if not q_text_el:
        return None
    stem = " ".join(q_text_el.get_text(" ", strip=True).split())
    if not stem:
        return None

    options: dict[str, str] = {}
    for opt in box.select(".question-option"):
        num = str(opt.get("data-option", "")).strip()
        letter = NUM_TO_LETTER.get(num)
        opt_text_el = opt.select_one(".option-text")
        if letter and opt_text_el:
            val = " ".join(opt_text_el.get_text(" ", strip=True).split())
            if val:
                options[letter] = val

    if not all(k in options for k in ("A", "B", "C", "D")) or correct_letter not in options:
        return None

    discuss_a = box.select_one(".question-actions a[href]")
    source_url = discuss_a["href"].strip() if discuss_a else page_url

    sol_el = box.select_one(".question-solution")
    explanation = " ".join(sol_el.get_text(" ", strip=True).split()) if sol_el else ""
    if not explanation:
        explanation = f"Correct option: {options[correct_letter]}"

    return {
        "mcq_id": make_mcq_id(source_url, stem),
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
        "explanation": explanation,
        "reference_source": source_url,
        "source_type": "Public web research",
        "rights_status": "pending_review",
        "medical_reviewer": "",
        "reviewed_at": "",
    }


def scrape_examveda() -> None:
    session = requests.Session()
    session.headers.update(HEADERS)

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    inserted_by_spec: Counter[str] = Counter()
    inserted_by_topic: Counter[str] = Counter()
    skipped = 0
    pages_fetched = 0

    for base_url, spec_code, paper, topic, max_pages in TARGETS:
        print(f"=== {spec_code} | {topic} ({base_url}) ===", flush=True)
        seen_first_stems: set[str] = set()
        for page in range(1, max_pages + 1):
            page_url = base_url if page == 1 else f"{base_url}?page={page}"
            try:
                resp = session.get(page_url, timeout=12)
                if resp.status_code == 404:
                    break
                resp.raise_for_status()
            except Exception as exc:
                print(f"  [WARN] {page_url}: {exc}", flush=True)
                break

            pages_fetched += 1
            soup = BeautifulSoup(resp.text, "lxml")
            boxes = soup.select("article.question-box")
            if not boxes:
                break

            # Stop if pagination wraps back to page 1
            first_el = boxes[0].select_one(".question-text")
            first_stem = " ".join(first_el.get_text(" ", strip=True).split()) if first_el else ""
            if first_stem and first_stem in seen_first_stems:
                break
            if first_stem:
                seen_first_stems.add(first_stem)

            page_hits = 0
            for box in boxes:
                row = parse_question_box(box, page_url, spec_code, paper, topic)
                if not row:
                    skipped += 1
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
            print(f"  Page {page}: +{page_hits} MCQs", flush=True)
            time.sleep(0.2)

    # Re-export all per-specialty CSVs from SQLite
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
        "source": "examveda.com",
        "pages_fetched": pages_fetched,
        "newly_inserted_this_run": sum(inserted_by_spec.values()),
        "total_mcqs_in_db": total_mcqs,
        "skipped_cards": skipped,
        "by_specialty_total": csv_counts,
        "newly_inserted_by_topic": dict(inserted_by_topic),
    }
    SUMMARY_PATH.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("\n=== EXAMVEDA SUMMARY ===", flush=True)
    print(json.dumps(summary, indent=2), flush=True)


if __name__ == "__main__":
    scrape_examveda()
