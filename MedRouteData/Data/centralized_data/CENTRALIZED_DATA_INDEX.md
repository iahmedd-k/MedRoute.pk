# MedicalTrack (`medicaltrack.me`) — Centralized Data Index

**Generated:** 2026-12-05  
**Scope:** Non-MCQ educational, regulatory, curriculum, and pathway planning data aligned with `PROJECT_PLAN/MedicalTrack-PK-Final-Execution-Document.md` and `PROJECT_PLAN/MedRoute-PK-Data-Inventory.xlsx`.  
**Exclusions:** Paid/copyrighted Q-banks (UWorld, Plabable, CrackMeds, Medicall, Amboss) and pirated PDF archives are excluded from scraping per `PROJECT_PLAN` governance rules and recorded only as student-preference metadata.

---

## 1. Reddit & Community Analysis (Student Preferences)

Search across `r/Pakmedschool`, `r/FCPS_Pk`, `r/step1`, and `r/PLABprep` shows Pakistani medical students and doctors primarily rely on:

| Category | Student-Preferred Platforms / Resources | How Students Use Them | MedicalTrack Governance Role |
|---|---|---|---|
| **Official Regulators & Exam Bodies** | `cpsp.edu.pk`, `pmdc.pk`, `uhs.edu.pk`, `numspak.edu.pk`, `prp.phf.gop.pk` | Exam dates, NRE/FCPS notices, house-job/hospital lists, PRP merit policy | **Official primary** (`Official source`) |
| **International Official Blueprints** | `usmle.org`, `gmc-uk.org` (PLAB), `mrcpuk.org`, `amc.org.au` | Official content outlines, scoring rules, IMG eligibility | **Official primary** (`Official source`) |
| **Pakistani Study & Syllabus Guides** | `fcpsworld.com`, `pakmedicine.co.uk`, `medicalgateway.net` | FCPS syllabus maps, CIP merit calculators, UHS modular MBBS block guides, OSPE/viva tips | **Trusted secondary reference** (`General guidance`) |
| **Free Concept & Anatomy References** | `teachmeanatomy.info`, `mednotes.in`, Anki (`AnKing`), YouTube (*Dirty Medicine*, *Pathoma*, *Krishna Sahith*) | Regional anatomy, high-yield basic science revision | **Trusted secondary reference** / Metadata only |
| **Q-Banks & Textbooks (Excluded from Scraping)** | *First Aid*, *Pathoma*, *Rafiullah*, *SK Series*, *UWorld*, *CrackMeds*, *Medicall*, *Plabable* | Active recall & MCQ practice | **User-provided resource** metadata only (no MCQ scraping) |

---

## 2. Centralized Data Outputs

All scraped data has been normalized and indexed in `MedRouteData/Data/centralized_data/`:

- **`documents.jsonl`**: 257 normalized document records (460,271 total words) across webpages, PDFs, and `.doc` files with `doc_id`, `domain`, `source_type`, `student_label`, `exam_tags`, `url`, `title`, `word_count`, `text_path`, and `text_preview`.
- **`medicaltrack_central.db`**: SQLite database with `sources`, `documents`, and `documents_fts` (FTS5 full-text search virtual table).
- **`sources_registry.json`**: Master registry of all 12 configured sources, governance classifications, and scrape stats.
- **`summary_report.json`**: Aggregate counts by domain, source type, and exam tag.

---

## 3. Scrape Results by Source

| Domain | Source Type | Documents Indexed | Status / Notes |
|---|---|---:|---|
| `usmle.org` | Official primary | 82 | 50 pages + 32 extracted PDFs (content outlines, scoring, competencies) |
| `pmdc.pk` | Official primary | 41 | NRE notices, approved house-job hospitals, recognised institutes, regulations |
| `fcpsworld.com` | Trusted secondary reference | 36 | 12 pages + 23 extracted PDFs + 1 doc (FCPS-I/II guides, CIP calculator) |
| `teachmeanatomy.info` | Trusted secondary reference | 30 | 30 URLs indexed (JS SPA; requires `playwright install` + `--js` for body text) |
| `pakmedicine.co.uk` | Trusted secondary reference | 25 | 25 pages (UHS modular MBBS blocks & year-wise guides) |
| `numspak.edu.pk` | Official primary | 24 | 20 pages + 4 extracted PDFs (MDS, postgraduate & undergraduate programmes) |
| `uhs.edu.pk` | Official primary | 17 | Partial crawl (stopped after slow PDF hang; core pages & notices saved) |
| `amc.org.au` | Official primary | 2 | 2 assessment accreditation pages |
| `cpsp.edu.pk` | Official primary | 0 | Blocked by Python SSL intermediate CA error (`unable to get local issuer certificate`) |
| `gmc-uk.org` | Official primary | 0 | Blocked/error on automated crawl |
| `mrcpuk.org` | Official primary | 0 | Stalled on crawl |
| `prp.phf.gop.pk` | Official primary | 0 | Redirected to `/login` (404) |

---

## 4. Quick Query Example

```python
import sqlite3
conn = sqlite3.connect("MedRouteData/Data/centralized_data/medicaltrack_central.db")
rows = conn.execute(
    "SELECT domain, exam_tags, title, url FROM documents_fts WHERE documents_fts MATCH 'NRE' LIMIT 5"
).fetchall()
```
