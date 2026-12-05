"""Initialize an isolated SQLite + CSV storage for FCPS specialty MCQs.

Strictly separated from `centralized_data/medicaltrack_central.db` and `web/`.
Per AGENTS.md and PROJECT_PLAN, only rights-cleared (official sample, licensed,
or MedicalTrack-authored) and medically reviewed questions may be marked 'approved'.
"""

from __future__ import annotations

import csv
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "fcps_mcq_bank.db"
TEMPLATES_DIR = BASE_DIR / "csv_templates"

FCPS_SPECIALTIES = [
    ("FCPS1-MED", "Medicine and Allied"),
    ("FCPS1-SURG", "Surgery and Allied"),
    ("FCPS1-GO", "Obstetrics and Gynaecology"),
    ("FCPS1-OPH", "Ophthalmology"),
    ("FCPS1-RAD", "Diagnostic Radiology"),
    ("FCPS1-PATH", "Pathology"),
    ("FCPS1-ANES", "Anaesthesiology"),
    ("FCPS1-ENT", "Otorhinolaryngology (ENT)"),
    ("FCPS1-PSY", "Psychiatry"),
    ("FCPS1-CM", "Community Medicine"),
    ("FCPS1-DENT", "Dentistry"),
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


def init_store() -> None:
    TEMPLATES_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS specialties (
            specialty_code TEXT PRIMARY KEY,
            specialty_name TEXT NOT NULL
        )
        """
    )
    cur.executemany(
        "INSERT OR IGNORE INTO specialties (specialty_code, specialty_name) VALUES (?, ?)",
        FCPS_SPECIALTIES,
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS mcqs (
            mcq_id TEXT PRIMARY KEY,
            specialty_code TEXT NOT NULL REFERENCES specialties(specialty_code),
            paper TEXT NOT NULL CHECK (paper IN ('Paper I', 'Paper II')),
            topic TEXT NOT NULL,
            question_stem TEXT NOT NULL,
            option_a TEXT NOT NULL,
            option_b TEXT NOT NULL,
            option_c TEXT NOT NULL,
            option_d TEXT NOT NULL,
            option_e TEXT,
            correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E')),
            explanation TEXT NOT NULL,
            reference_source TEXT NOT NULL,
            source_type TEXT NOT NULL CHECK (source_type IN ('Official sample', 'Licensed partner', 'MedicalTrack-authored', 'Public web research')),
            rights_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (rights_status IN ('pending_review', 'approved', 'rejected')),
            medical_reviewer TEXT,
            reviewed_at TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
        """
    )

    cur.execute("CREATE INDEX IF NOT EXISTS idx_mcqs_specialty ON mcqs(specialty_code, paper, rights_status)")
    conn.commit()
    conn.close()

    # Create isolated per-specialty CSV templates
    for code, _ in FCPS_SPECIALTIES:
        csv_path = TEMPLATES_DIR / f"{code.lower()}.csv"
        if not csv_path.exists():
            with csv_path.open("w", newline="", encoding="utf-8") as f:
                writer = csv.writer(f)
                writer.writerow(CSV_COLUMNS)

    print(f"Initialized isolated FCPS MCQ database at {DB_PATH}")
    print(f"Created {len(FCPS_SPECIALTIES)} per-specialty CSV templates in {TEMPLATES_DIR}")


if __name__ == "__main__":
    init_store()
