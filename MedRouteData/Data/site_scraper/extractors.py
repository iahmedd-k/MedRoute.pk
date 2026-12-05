"""Content extractors for HTML pages, PDFs, and office documents."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

from bs4 import BeautifulSoup, Tag

from .utils import normalize_url

# Tags that rarely contain useful article/body text
NOISE_TAGS = (
    "script",
    "style",
    "noscript",
    "svg",
    "iframe",
    "canvas",
    "template",
)

BOILERPLATE_TAGS = ("nav", "footer", "aside")


@dataclass
class ExtractedPage:
    """Structured content extracted from an HTML page."""

    url: str
    title: str
    description: str
    text: str
    markdown: str
    word_count: int
    links: list[str] = field(default_factory=list)
    asset_links: list[str] = field(default_factory=list)
    image_links: list[str] = field(default_factory=list)


def _clean_whitespace(text: str) -> str:
    """Normalize blank lines and trailing spaces."""
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.splitlines()]
    cleaned: list[str] = []
    blank_count = 0
    for line in lines:
        if not line:
            blank_count += 1
            if blank_count <= 1:
                cleaned.append("")
        else:
            blank_count = 0
            cleaned.append(line)
    return "\n".join(cleaned).strip()


def _extract_markdown(root: Tag) -> str:
    """Convert key HTML block elements into clean Markdown."""
    blocks: list[str] = []

    def walk(node: Tag) -> None:
        for child in node.children:
            if not isinstance(child, Tag):
                continue
            name = child.name.lower()
            if name in ("h1", "h2", "h3", "h4", "h5", "h6"):
                level = int(name[1])
                txt = child.get_text(" ", strip=True)
                if txt:
                    blocks.append(f"{'#' * level} {txt}")
            elif name == "p":
                txt = child.get_text(" ", strip=True)
                if txt:
                    blocks.append(txt)
            elif name in ("ul", "ol"):
                items = []
                for idx, li in enumerate(child.find_all("li", recursive=False), start=1):
                    txt = li.get_text(" ", strip=True)
                    if txt:
                        prefix = f"{idx}." if name == "ol" else "-"
                        items.append(f"{prefix} {txt}")
                if items:
                    blocks.append("\n".join(items))
            elif name == "pre":
                code = child.get_text("\n", strip=True)
                if code:
                    blocks.append(f"```\n{code}\n```")
            elif name == "blockquote":
                txt = child.get_text(" ", strip=True)
                if txt:
                    blocks.append(f"> {txt}")
            elif name == "table":
                rows: list[str] = []
                for tr in child.find_all("tr"):
                    cells = [
                        c.get_text(" ", strip=True).replace("|", "\\|")
                        for c in tr.find_all(["th", "td"])
                    ]
                    if cells:
                        rows.append("| " + " | ".join(cells) + " |")
                if rows:
                    if len(rows) > 1:
                        col_count = rows[0].count("|") - 1
                        sep = "| " + " | ".join(["---"] * max(1, col_count)) + " |"
                        rows.insert(1, sep)
                    blocks.append("\n".join(rows))
            else:
                walk(child)

    walk(root)
    return "\n\n".join(blocks).strip()


def extract_html_content(
    html: str,
    page_url: str,
    strip_boilerplate: bool = True,
) -> ExtractedPage:
    """Parse HTML into clean text, markdown, metadata, and discovered links."""
    soup = BeautifulSoup(html, "lxml")

    title = ""
    if soup.title and soup.title.string:
        title = soup.title.string.strip()

    description = ""
    meta_desc = soup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
    if meta_desc and meta_desc.get("content"):
        description = str(meta_desc["content"]).strip()

    # Collect all links BEFORE stripping nav/footer so crawling discovers the whole site
    links: list[str] = []
    asset_links: list[str] = []
    image_links: list[str] = []
    seen_links: set[str] = set()

    for tag in soup.find_all("a", href=True):
        norm = normalize_url(str(tag["href"]), base_url=page_url)
        if norm and norm not in seen_links:
            seen_links.add(norm)
            links.append(norm)

    for tag in soup.find_all(["embed", "object", "iframe"]):
        src = tag.get("src") or tag.get("data")
        if src:
            norm = normalize_url(str(src), base_url=page_url)
            if norm and norm not in seen_links:
                seen_links.add(norm)
                asset_links.append(norm)

    seen_imgs: set[str] = set()
    for img in soup.find_all("img", src=True):
        norm = normalize_url(str(img["src"]), base_url=page_url)
        if norm and norm not in seen_imgs:
            seen_imgs.add(norm)
            image_links.append(norm)

    # Remove non-content tags
    for tag_name in NOISE_TAGS:
        for el in soup.find_all(tag_name):
            el.decompose()

    if strip_boilerplate:
        for tag_name in BOILERPLATE_TAGS:
            for el in soup.find_all(tag_name):
                el.decompose()

    content_root = soup.find("main") or soup.find("article") or soup.body or soup

    raw_text = content_root.get_text("\n", strip=True)
    text = _clean_whitespace(raw_text)
    markdown = _extract_markdown(content_root)
    if not markdown and text:
        markdown = text

    # Fallback if <main>/<article> was nearly empty compared to <body>
    if strip_boilerplate and len(text) < 120 and soup.body is not None and content_root is not soup.body:
        body_text = _clean_whitespace(soup.body.get_text("\n", strip=True))
        if len(body_text) > len(text):
            text = body_text
            markdown = _extract_markdown(soup.body) or body_text

    if title and not markdown.startswith("# "):
        markdown = f"# {title}\n\n{markdown}".strip()

    word_count = len(text.split()) if text else 0

    return ExtractedPage(
        url=page_url,
        title=title,
        description=description,
        text=text,
        markdown=markdown,
        word_count=word_count,
        links=links,
        asset_links=asset_links,
        image_links=image_links,
    )


def extract_pdf_text(pdf_path: Path) -> str:
    """Extract text from a PDF file using pypdf, with pdfplumber as fallback."""
    chunks: list[str] = []

    try:
        from pypdf import PdfReader

        reader = PdfReader(str(pdf_path))
        for idx, page in enumerate(reader.pages, start=1):
            page_text = (page.extract_text() or "").strip()
            if page_text:
                chunks.append(f"--- Page {idx} ---\n{page_text}")
    except Exception:
        chunks = []

    combined = "\n\n".join(chunks).strip()
    if combined:
        return combined

    # Fallback to pdfplumber for tricky layouts
    try:
        import pdfplumber

        plumber_chunks: list[str] = []
        with pdfplumber.open(str(pdf_path)) as pdf:
            for idx, page in enumerate(pdf.pages, start=1):
                page_text = (page.extract_text() or "").strip()
                if page_text:
                    plumber_chunks.append(f"--- Page {idx} ---\n{page_text}")
        return "\n\n".join(plumber_chunks).strip()
    except Exception:
        return ""


def extract_docx_text(docx_path: Path) -> str:
    """Extract paragraph and table text from a .docx file."""
    try:
        from docx import Document

        doc = Document(str(docx_path))
        parts: list[str] = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells]
                if any(cells):
                    parts.append(" | ".join(cells))
        return "\n\n".join(parts).strip()
    except Exception:
        return ""


def extract_document_text(file_path: Path) -> str | None:
    """Extract plain text from supported document formats; return None if unsupported."""
    ext = file_path.suffix.lower()
    if ext == ".pdf":
        return extract_pdf_text(file_path)
    if ext == ".docx":
        return extract_docx_text(file_path)
    if ext in (".txt", ".md", ".csv", ".tsv", ".json", ".xml"):
        try:
            return file_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            return None
    return None
