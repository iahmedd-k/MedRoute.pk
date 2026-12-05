"""Core BFS website crawler and local content archiver."""

from __future__ import annotations

import json
import re
import time
from collections import deque
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable
from urllib.parse import urlparse

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from .extractors import extract_document_text, extract_html_content
from .utils import (
    DOCUMENT_EXTENSIONS,
    IMAGE_EXTENSIONS,
    SKIP_EXTENSIONS,
    get_url_extension,
    guess_extension_from_content_type,
    is_same_site,
    load_robots_parser,
    normalize_url,
    safe_filename_from_url,
)

DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (compatible; LocalSiteScraper/1.0; +https://localhost)"
)


@dataclass
class ScrapeConfig:
    """Configuration for a website scrape run."""

    seed_url: str
    output_dir: Path
    max_pages: int = 200
    max_depth: int = 5
    delay: float = 0.5
    timeout: int = 20
    allow_subdomains: bool = False
    include_prefix: str | None = None
    exclude_patterns: list[str] = field(default_factory=list)
    ignore_robots: bool = False
    use_js: bool = False
    use_sitemap: bool = False
    save_html: bool = False
    download_images: bool = False
    extract_docs: bool = True
    strip_boilerplate: bool = True
    user_agent: str = DEFAULT_USER_AGENT


@dataclass
class ScrapeStats:
    """Summary counters for a scrape run."""

    pages_crawled: int = 0
    pdfs_downloaded: int = 0
    docs_downloaded: int = 0
    images_downloaded: int = 0
    text_extracted_files: int = 0
    errors: int = 0
    skipped: int = 0


class SiteScraper:
    """Crawls a website and saves all text, PDFs, documents, and metadata locally."""

    def __init__(
        self,
        config: ScrapeConfig,
        on_event: Callable[[str, str], None] | None = None,
    ) -> None:
        self.config = config
        self.on_event = on_event or (lambda kind, msg: None)
        self.stats = ScrapeStats()

        norm_seed = normalize_url(config.seed_url)
        if not norm_seed:
            raise ValueError(f"Invalid seed URL: {config.seed_url}")
        self.seed_url = norm_seed
        self.seed_netloc = urlparse(self.seed_url).netloc

        self.session = self._build_session()
        self.robots = (
            None
            if config.ignore_robots
            else load_robots_parser(self.seed_url, self.session, timeout=config.timeout)
        )
        self._exclude_regexes = [
            re.compile(pat, re.I) for pat in config.exclude_patterns
        ]

        # Prepare output directories
        self.out_dir = Path(config.output_dir)
        self.pages_dir = self.out_dir / "pages"
        self.pdfs_dir = self.out_dir / "pdfs"
        self.docs_dir = self.out_dir / "docs"
        self.html_dir = self.out_dir / "raw_html"
        self.images_dir = self.out_dir / "images"

        self.out_dir.mkdir(parents=True, exist_ok=True)
        self.pages_dir.mkdir(exist_ok=True)
        self.pdfs_dir.mkdir(exist_ok=True)
        self.docs_dir.mkdir(exist_ok=True)
        if config.save_html:
            self.html_dir.mkdir(exist_ok=True)
        if config.download_images:
            self.images_dir.mkdir(exist_ok=True)

        self.visited_urls: set[str] = set()
        self.downloaded_assets: set[str] = set()
        self.error_log: list[dict[str, str]] = []

    def _build_session(self) -> requests.Session:
        session = requests.Session()
        session.headers.update({"User-Agent": self.config.user_agent})
        retry = Retry(
            total=3,
            backoff_factor=0.8,
            status_forcelist=[429, 500, 502, 503, 504],
            allowed_methods=["GET", "HEAD"],
        )
        adapter = HTTPAdapter(max_retries=retry)
        session.mount("http://", adapter)
        session.mount("https://", adapter)
        return session

    def _is_allowed(self, url: str) -> bool:
        if not is_same_site(url, self.seed_netloc, self.config.allow_subdomains):
            return False
        if self.config.include_prefix and not url.startswith(self.config.include_prefix):
            return False
        for rx in self._exclude_regexes:
            if rx.search(url):
                return False
        if self.robots and not self.robots.can_fetch(self.config.user_agent, url):
            return False
        return True

    def _fetch_sitemap_urls(self) -> list[str]:
        parsed = urlparse(self.seed_url)
        sitemap_url = f"{parsed.scheme}://{parsed.netloc}/sitemap.xml"
        discovered: list[str] = []
        try:
            resp = self.session.get(sitemap_url, timeout=self.config.timeout)
            if resp.status_code != 200:
                return []
            locs = re.findall(r"<loc>\s*(.*?)\s*</loc>", resp.text, flags=re.I)
            for loc in locs:
                norm = normalize_url(loc)
                if norm and self._is_allowed(norm):
                    discovered.append(norm)
        except requests.RequestException:
            pass
        return discovered

    def _record_error(self, url: str, reason: str) -> None:
        self.stats.errors += 1
        self.error_log.append({"url": url, "error": reason})
        self.on_event("error", f"{url} -> {reason}")

    def _download_binary(
        self,
        url: str,
        resp: requests.Response | None = None,
        is_image: bool = False,
    ) -> None:
        if url in self.downloaded_assets:
            return
        self.downloaded_assets.add(url)

        try:
            if resp is None:
                resp = self.session.get(url, timeout=self.config.timeout, stream=True)
                resp.raise_for_status()

            content_type = resp.headers.get("Content-Type", "")
            ext = get_url_extension(url) or guess_extension_from_content_type(content_type)
            if not ext:
                ext = ".bin"

            if is_image or ext in IMAGE_EXTENSIONS:
                target_dir = self.images_dir
            elif ext == ".pdf":
                target_dir = self.pdfs_dir
            else:
                target_dir = self.docs_dir

            filename = safe_filename_from_url(url, default_ext=ext)
            if not filename.lower().endswith(ext):
                filename = f"{Path(filename).stem}{ext}"
            dest = target_dir / filename

            with open(dest, "wb") as fh:
                for chunk in resp.iter_content(chunk_size=65536):
                    if chunk:
                        fh.write(chunk)

            if ext == ".pdf":
                self.stats.pdfs_downloaded += 1
            elif is_image or ext in IMAGE_EXTENSIONS:
                self.stats.images_downloaded += 1
            else:
                self.stats.docs_downloaded += 1

            extracted_text_path: str | None = None
            if self.config.extract_docs and not (is_image or ext in IMAGE_EXTENSIONS):
                text = extract_document_text(dest)
                if text:
                    txt_dest = dest.with_suffix(".txt")
                    txt_dest.write_text(text, encoding="utf-8")
                    extracted_text_path = str(txt_dest.relative_to(self.out_dir))
                    self.stats.text_extracted_files += 1

            record = {
                "url": url,
                "saved_path": str(dest.relative_to(self.out_dir)),
                "extracted_text_path": extracted_text_path,
                "content_type": content_type,
                "size_bytes": dest.stat().st_size,
                "fetched_at": datetime.now(timezone.utc).isoformat(),
            }
            with open(self.out_dir / "files.jsonl", "a", encoding="utf-8") as f:
                f.write(json.dumps(record, ensure_ascii=False) + "\n")

            self.on_event("file", f"Saved {dest.name}")
        except Exception as exc:
            self._record_error(url, str(exc))

    def _fetch_html_with_playwright(self, page_obj, url: str) -> tuple[str, str]:
        """Render a JS-heavy page with Playwright and return (final_url, html)."""
        page_obj.goto(url, wait_until="networkidle", timeout=self.config.timeout * 1000)
        return page_obj.url, page_obj.content()

    def run(self) -> ScrapeStats:
        """Execute the crawl and return summary statistics."""
        started_at = datetime.now(timezone.utc).isoformat()
        (self.out_dir / "pages.jsonl").write_text("", encoding="utf-8")
        (self.out_dir / "files.jsonl").write_text("", encoding="utf-8")

        queue: deque[tuple[str, int]] = deque([(self.seed_url, 0)])
        queued_urls: set[str] = {self.seed_url}

        if self.config.use_sitemap:
            sitemap_urls = self._fetch_sitemap_urls()
            for u in sitemap_urls:
                if u not in queued_urls:
                    queued_urls.add(u)
                    queue.append((u, 1))
            if sitemap_urls:
                self.on_event("info", f"Loaded {len(sitemap_urls)} URLs from sitemap.xml")

        pw_context = None
        pw_browser = None
        pw_page = None
        if self.config.use_js:
            from playwright.sync_api import sync_playwright

            pw_context = sync_playwright().start()
            pw_browser = pw_context.chromium.launch(headless=True)
            pw_page = pw_browser.new_page(user_agent=self.config.user_agent)

        try:
            while queue and self.stats.pages_crawled < self.config.max_pages:
                url, depth = queue.popleft()
                if url in self.visited_urls:
                    continue
                if depth > self.config.max_depth:
                    self.stats.skipped += 1
                    continue
                if not self._is_allowed(url):
                    self.stats.skipped += 1
                    continue

                ext = get_url_extension(url)
                if ext in SKIP_EXTENSIONS:
                    self.stats.skipped += 1
                    continue
                if ext in IMAGE_EXTENSIONS:
                    if self.config.download_images:
                        self._download_binary(url, is_image=True)
                    continue
                if ext in DOCUMENT_EXTENSIONS:
                    self.visited_urls.add(url)
                    self._download_binary(url)
                    continue

                self.visited_urls.add(url)

                if self.stats.pages_crawled > 0 and self.config.delay > 0:
                    time.sleep(self.config.delay)

                try:
                    if pw_page is not None:
                        final_url, html = self._fetch_html_with_playwright(pw_page, url)
                        content_type = "text/html"
                        resp = None
                    else:
                        resp = self.session.get(
                            url, timeout=self.config.timeout, stream=True
                        )
                        resp.raise_for_status()
                        final_url = normalize_url(resp.url) or url
                        content_type = resp.headers.get("Content-Type", "").lower()

                        # If server returns a PDF or non-HTML file on an extensionless URL
                        if "text/html" not in content_type and "application/xhtml" not in content_type:
                            if "image/" in content_type:
                                if self.config.download_images:
                                    self._download_binary(final_url, resp=resp, is_image=True)
                            else:
                                self._download_binary(final_url, resp=resp)
                            continue

                        html = resp.text

                    extracted = extract_html_content(
                        html,
                        page_url=final_url,
                        strip_boilerplate=self.config.strip_boilerplate,
                    )

                    base_name = Path(safe_filename_from_url(final_url, default_ext=".txt")).stem
                    txt_path = self.pages_dir / f"{base_name}.txt"
                    md_path = self.pages_dir / f"{base_name}.md"
                    txt_path.write_text(extracted.text, encoding="utf-8")
                    md_path.write_text(extracted.markdown, encoding="utf-8")

                    html_rel: str | None = None
                    if self.config.save_html:
                        html_path = self.html_dir / f"{base_name}.html"
                        html_path.write_text(html, encoding="utf-8")
                        html_rel = str(html_path.relative_to(self.out_dir))

                    page_record = {
                        "url": final_url,
                        "depth": depth,
                        "title": extracted.title,
                        "description": extracted.description,
                        "word_count": extracted.word_count,
                        "text_path": str(txt_path.relative_to(self.out_dir)),
                        "markdown_path": str(md_path.relative_to(self.out_dir)),
                        "html_path": html_rel,
                        "links_found": len(extracted.links),
                        "fetched_at": datetime.now(timezone.utc).isoformat(),
                    }
                    with open(self.out_dir / "pages.jsonl", "a", encoding="utf-8") as f:
                        f.write(json.dumps(page_record, ensure_ascii=False) + "\n")

                    self.stats.pages_crawled += 1
                    self.on_event(
                        "page",
                        f"[{self.stats.pages_crawled}/{self.config.max_pages}] {final_url} ({extracted.word_count} words)",
                    )

                    # Queue discovered links and embedded assets
                    for asset_url in extracted.asset_links:
                        if asset_url not in self.downloaded_assets and self._is_allowed(asset_url):
                            self._download_binary(asset_url)

                    if self.config.download_images:
                        for img_url in extracted.image_links:
                            if img_url not in self.downloaded_assets and self._is_allowed(img_url):
                                self._download_binary(img_url, is_image=True)

                    for link in extracted.links:
                        link_ext = get_url_extension(link)
                        if link_ext in DOCUMENT_EXTENSIONS:
                            if link not in self.downloaded_assets and self._is_allowed(link):
                                self._download_binary(link)
                        elif link not in self.visited_urls and link not in queued_urls:
                            if depth + 1 <= self.config.max_depth and self._is_allowed(link):
                                queued_urls.add(link)
                                queue.append((link, depth + 1))

                except Exception as exc:
                    self._record_error(url, str(exc))
        finally:
            if pw_browser is not None:
                pw_browser.close()
            if pw_context is not None:
                pw_context.stop()

        manifest = {
            "seed_url": self.seed_url,
            "started_at": started_at,
            "finished_at": datetime.now(timezone.utc).isoformat(),
            "config": {
                **asdict(self.config),
                "output_dir": str(self.out_dir),
            },
            "stats": asdict(self.stats),
            "errors": self.error_log,
        }
        (self.out_dir / "manifest.json").write_text(
            json.dumps(manifest, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        return self.stats
