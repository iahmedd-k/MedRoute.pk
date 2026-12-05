# Isolated FCPS Specialty MCQ Storage

This directory is **strictly isolated** from `centralized_data/medicaltrack_central.db` and the `web/` application.

## Governance Rules (per `AGENTS.md` & `PROJECT_PLAN`)
1. **No unapproved third-party Q-bank scraping**: Do not scrape or import copyrighted question banks or recalled MCQs without a separately approved rights and medical-review process.
2. **Permitted sources only**: `Official sample`, `Licensed partner`, or `MedicalTrack-authored`.
3. **Review gate**: Every row defaults to `rights_status = 'pending_review'` and requires `medical_reviewer` + `reviewed_at` before `rights_status = 'approved'`.

## Files
- `init_mcq_store.py`: Creates `fcps_mcq_bank.db` (SQLite with specialty foreign keys, `CHECK` constraints, and review status) and per-specialty CSV templates in `csv_templates/`.
- `fcps_mcq_bank.db`: Isolated SQLite database for FCPS specialty MCQs.
- `csv_templates/*.csv`: Separate CSV files per FCPS specialty (`fcps1-med.csv`, `fcps1-surg.csv`, `fcps1-go.csv`, etc.).
