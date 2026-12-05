"""Utility helpers for URL normalization, safe filenames, and robots.txt."""

from __future__ import annotations

import hashlib
import mimetypes
import re
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urljoin, urlparse, urlunparse
from urllib.robotparser import RobotFileParser

import requests

# Query parameters commonly used for tracking that should be stripped for deduplication
TRACKING_PARAMS = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "fbclid",
    "gclid",
    "mc_cid",
    "mc_eid",
    "ref",
}

DOCUMENT_EXTENSIONS = {
    ".pdf",
    ".doc",
    ".docx",
    ".ppt",
    ".pptx",
    ".xls",
    ".xlsx",
    ".csv",
    ".tsv",
    ".txt",
    ".md",
    ".rtf",
    ".odt",
    ".ods",
    ".odp",
    ".json",
    ".xml",
    ".zip",
    ".tar",
    ".gz",
    ".epub",
}

IMAGE_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".svg",
    ".bmp",
    ".ico",
    ".tiff",
}

SKIP_EXTENSIONS = {
    ".css",
    ".js",
    ".mjs",
    ".woff",
    ".woff2",
    ".ttf",
    ".eot",
    ".mp4",
    ".webm",
    ".mp3",
    ".wav",
    ".avi",
    ".mov",
}

CONTENT_TYPE_TO_EXT = {
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/vnd.ms-powerpoint": ".ppt",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
    "application/vnd.ms-excel": ".xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
    "text/csv": ".csv",
    "text/plain": ".txt",
    "text/markdown": ".md",
    "application/json": ".json",
    "application/xml": ".xml",
    "text/xml": ".xml",
    "application/zip": ".zip",
    "application/epub+zip": ".epub",
}


def normalize_url(url: str, base_url: str | None = None) -> str | None:
    """Resolve relative URLs, strip fragments/tracking params, and normalize."""
    if not url:
        return None
    url = url.strip()
    if url.startswith(("mailto:", "tel:", "javascript:", "data:", "#")):
        return None

    if base_url:
        url = urljoin(base_url, url)

    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None

    # Normalize scheme and host to lowercase; remove default ports
    scheme = parsed.scheme.lower()
    netloc = parsed.netloc.lower()
    if scheme == "http" and netloc.endswith(":80"):
        netloc = netloc[:-3]
    elif scheme == "https" and netloc.endswith(":443"):
        netloc = netloc[:-4]

    path = parsed.path or "/"
    if path != "/" and path.endswith("/"):
        path = path.rstrip("/")

    # Strip tracking parameters while keeping meaningful query params sorted
    query_pairs = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=True)
        if k.lower() not in TRACKING_PARAMS
    ]
    query_pairs.sort()
    query = urlencode(query_pairs)

    return urlunparse((scheme, netloc, path, "", query, ""))


def is_same_site(url: str, seed_netloc: str, allow_subdomains: bool = False) -> bool:
    """Check whether URL belongs to the target domain (or subdomain if enabled)."""
    host = urlparse(url).netloc.lower()
    seed = seed_netloc.lower()
    if host == seed:
        return True
    if allow_subdomains:
        base_seed = seed[4:] if seed.startswith("www.") else seed
        return host == base_seed or host.endswith(f".{base_seed}")
    # Treat www.domain.com and domain.com as equivalent
    return host.removeprefix("www.") == seed.removeprefix("www.")


def get_url_extension(url: str) -> str:
    """Return lowercase file extension from URL path, or empty string."""
    path = urlparse(url).path
    suffix = Path(path).suffix.lower()
    return suffix if len(suffix) <= 10 else ""


def guess_extension_from_content_type(content_type: str | None) -> str:
    """Map HTTP Content-Type header to a file extension."""
    if not content_type:
        return ""
    mime = content_type.split(";")[0].strip().lower()
    if mime in CONTENT_TYPE_TO_EXT:
        return CONTENT_TYPE_TO_EXT[mime]
    guessed = mimetypes.guess_extension(mime)
    return guessed or ""


def safe_filename_from_url(url: str, default_ext: str = ".txt", max_len: int = 120) -> str:
    """Create a deterministic, filesystem-safe filename from a URL."""
    parsed = urlparse(url)
    path = parsed.path.strip("/")
    raw_name = path.replace("/", "_") if path else "index"
    if parsed.query:
        q_hash = hashlib.sha256(parsed.query.encode("utf-8")).hexdigest()[:8]
        raw_name = f"{raw_name}_{q_hash}"

    # Replace unsafe Windows/POSIX characters
    sanitized = re.sub(r'[<>:"/\\|?*\x00-\x1f\s]+', "_", raw_name).strip("._")
    if not sanitized:
        sanitized = "page"

    # Preserve or attach extension
    existing_ext = Path(sanitized).suffix.lower()
    if existing_ext and len(existing_ext) <= 10:
        stem = sanitized[: -len(existing_ext)]
        ext = existing_ext
    else:
        stem = sanitized
        ext = default_ext

    url_hash = hashlib.sha256(url.encode("utf-8")).hexdigest()[:8]
    max_stem = max(16, max_len - len(ext) - len(url_hash) - 1)
    if len(stem) > max_stem:
        stem = stem[:max_stem]

    return f"{stem}_{url_hash}{ext}"


def load_robots_parser(
    seed_url: str, session: requests.Session, timeout: int = 10
) -> RobotFileParser | None:
    """Fetch and parse robots.txt for the seed site; return None if unavailable."""
    parsed = urlparse(seed_url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    rp = RobotFileParser()
    rp.set_url(robots_url)
    try:
        resp = session.get(robots_url, timeout=timeout)
        if resp.status_code == 200:
            rp.parse(resp.text.splitlines())
            return rp
    except requests.RequestException:
        pass
    return None
