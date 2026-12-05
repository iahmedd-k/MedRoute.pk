"""CLI entrypoint for the local website content scraper."""

from __future__ import annotations

import argparse
from pathlib import Path
from urllib.parse import urlparse

from rich.console import Console
from rich.table import Table

from site_scraper import ScrapeConfig, SiteScraper

console = Console()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Crawl a website and save all text, PDFs, documents, and metadata locally."
    )
    parser.add_argument("url", help="Seed URL to scrape (e.g. https://example.com)")
    parser.add_argument(
        "-o",
        "--output",
        help="Output directory (defaults to ./scraped_data/<domain>)",
    )
    parser.add_argument(
        "--max-pages",
        type=int,
        default=200,
        help="Maximum number of HTML pages to crawl (default: 200)",
    )
    parser.add_argument(
        "--max-depth",
        type=int,
        default=5,
        help="Maximum link depth from seed URL (default: 5)",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.5,
        help="Delay in seconds between page requests (default: 0.5)",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=20,
        help="Request timeout in seconds (default: 20)",
    )
    parser.add_argument(
        "--allow-subdomains",
        action="store_true",
        help="Also crawl subdomains of the target site",
    )
    parser.add_argument(
        "--include-prefix",
        help="Only crawl URLs starting with this prefix",
    )
    parser.add_argument(
        "--exclude",
        action="append",
        default=[],
        help="Regex pattern to exclude URLs (can be passed multiple times)",
    )
    parser.add_argument(
        "--ignore-robots",
        action="store_true",
        help="Ignore robots.txt rules",
    )
    parser.add_argument(
        "--js",
        action="store_true",
        help="Render pages using headless Chromium (Playwright) for JS-heavy/SPA sites",
    )
    parser.add_argument(
        "--use-sitemap",
        action="store_true",
        help="Seed crawl queue with URLs from /sitemap.xml",
    )
    parser.add_argument(
        "--save-html",
        action="store_true",
        help="Also save raw HTML files in raw_html/",
    )
    parser.add_argument(
        "--download-images",
        action="store_true",
        help="Also download images into images/",
    )
    parser.add_argument(
        "--no-extract-docs",
        action="store_true",
        help="Skip extracting plain text from downloaded PDFs/DOCX files",
    )
    parser.add_argument(
        "--keep-boilerplate",
        action="store_true",
        help="Keep nav/footer/aside text instead of stripping boilerplate",
    )
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    url = args.url.strip()
    if not url.startswith(("http://", "https://")):
        url = f"https://{url}"

    if args.output:
        output_dir = Path(args.output)
    else:
        domain = urlparse(url).netloc.replace(":", "_").removeprefix("www.") or "site"
        output_dir = Path("scraped_data") / domain

    config = ScrapeConfig(
        seed_url=url,
        output_dir=output_dir,
        max_pages=args.max_pages,
        max_depth=args.max_depth,
        delay=args.delay,
        timeout=args.timeout,
        allow_subdomains=args.allow_subdomains,
        include_prefix=args.include_prefix,
        exclude_patterns=args.exclude,
        ignore_robots=args.ignore_robots,
        use_js=args.js,
        use_sitemap=args.use_sitemap,
        save_html=args.save_html,
        download_images=args.download_images,
        extract_docs=not args.no_extract_docs,
        strip_boilerplate=not args.keep_boilerplate,
    )

    def on_event(kind: str, msg: str) -> None:
        if kind == "page":
            console.print(f"[green]PAGE[/green]  {msg}")
        elif kind == "file":
            console.print(f"[cyan]FILE[/cyan]  {msg}")
        elif kind == "info":
            console.print(f"[blue]INFO[/blue]  {msg}")
        elif kind == "error":
            console.print(f"[red]ERR[/red]   {msg}")

    console.print(f"[bold]Starting scrape:[/bold] {url}")
    console.print(f"[bold]Saving to:[/bold]       {output_dir.resolve()}\n")

    scraper = SiteScraper(config, on_event=on_event)
    stats = scraper.run()

    table = Table(title="Scrape Summary")
    table.add_column("Metric", style="bold")
    table.add_column("Count", justify="right")
    table.add_row("Pages crawled", str(stats.pages_crawled))
    table.add_row("PDFs downloaded", str(stats.pdfs_downloaded))
    table.add_row("Other docs downloaded", str(stats.docs_downloaded))
    table.add_row("Docs with text extracted", str(stats.text_extracted_files))
    table.add_row("Images downloaded", str(stats.images_downloaded))
    table.add_row("Skipped", str(stats.skipped))
    table.add_row("Errors", str(stats.errors))

    console.print()
    console.print(table)
    console.print(f"\nManifest saved to: [bold]{(output_dir / 'manifest.json').resolve()}[/bold]")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
