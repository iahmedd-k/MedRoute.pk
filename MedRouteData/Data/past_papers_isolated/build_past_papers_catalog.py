"""Build an isolated catalog of all collected past papers, sample papers, OSPE guides, and mock exams."""

from __future__ import annotations

import json
import sqlite3
from collections import Counter
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent.parent
CENTRAL_JSONL = DATA_DIR / "centralized_data" / "documents.jsonl"
OUT_DIR = Path(__file__).resolve().parent

KEYWORDS = [
    "sample",
    "past",
    "paper",
    "mock",
    "ospe",
    "viva",
    "eratta",
    "errata",
    "syllabus",
    "guideline",
    "question",
]


def build_catalog() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    db_path = OUT_DIR / "past_papers.db"
    json_path = OUT_DIR / "past_papers_catalog.json"
    md_path = OUT_DIR / "PAST_PAPERS_INDEX.md"

    if db_path.exists():
        db_path.unlink()

    items: list[dict[str, Any]] = []
    if CENTRAL_JSONL.exists():
        for line in CENTRAL_JSONL.read_text(encoding="utf-8", errors="replace").splitlines():
            if not line.strip():
                continue
            rec = json.loads(line)
            hay = f"{rec.get('title', '')} {rec.get('url', '')}".lower()
            if any(k in hay for k in KEYWORDS):
                items.append(rec)

    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE past_papers (
            doc_id TEXT PRIMARY KEY,
            domain TEXT,
            source_type TEXT,
            exam_tags TEXT,
            content_kind TEXT,
            title TEXT,
            url TEXT,
            word_count INTEGER,
            text_path TEXT,
            raw_file_path TEXT
        )
        """
    )
    for it in items:
        cur.execute(
            "INSERT OR REPLACE INTO past_papers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                it["doc_id"],
                it["domain"],
                it["source_type"],
                json.dumps(it.get("exam_tags", [])),
                it["content_kind"],
                it["title"],
                it["url"],
                it.get("word_count", 0),
                it.get("text_path"),
                it.get("raw_file_path"),
            ),
        )
    conn.commit()
    conn.close()

    by_domain = Counter(it["domain"] for it in items)
    by_kind = Counter(it["content_kind"] for it in items)
    catalog = {
        "total_items": len(items),
        "by_domain": dict(by_domain),
        "by_kind": dict(by_kind),
        "items": items,
    }
    json_path.write_text(json.dumps(catalog, indent=2, ensure_ascii=False), encoding="utf-8")

    lines = [
        "# MedicalTrack — Past, Sample & Mock Papers Catalog",
        "",
        f"**Total indexed items:** {len(items)}",
        "",
        "## Breakdown by Source Domain",
        "",
        "| Domain | Count |",
        "|---|---:|",
    ]
    for dom, cnt in by_domain.most_common():
        lines.append(f"| `{dom}` | {cnt} |")

    lines.extend(["", "## Sample Highlights", ""])
    for it in items[:25]:
        lines.append(f"- **[{it['domain']}]** {it['title']} (`{it['content_kind']}`, {it.get('word_count', 0)} words) — {it['url']}")

    md_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Indexed {len(items)} past/sample/mock paper items into {db_path} and {json_path}")


if __name__ == "__main__":
    build_catalog()
