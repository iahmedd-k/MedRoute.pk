# Local Website Content Scraper

A Python scraper that crawls any website you give it and saves all extracted text, Markdown, PDFs, office documents, and metadata locally under `scraped_data/`.

## Features
- **Full-site BFS crawl**: Discovers internal links up to configurable depth and page limits.
- **Clean text & Markdown**: Strips scripts, styles, and boilerplate (`nav`, `footer`, `aside`) to save readable `.txt` and `.md` files for every page.
- **PDF & Document downloader**: Automatically detects and downloads `.pdf`, `.docx`, `.xlsx`, `.pptx`, `.csv`, `.txt`, `.json`, `.xml`, `.zip`, etc. (both by URL extension and HTTP `Content-Type`).
- **Automatic PDF/DOCX text extraction**: Extracts plain text from downloaded PDFs (`pypdf` + `pdfplumber` fallback) and `.docx` files (`python-docx`) into companion `.txt` files.
- **JS-rendered site support**: Pass `--js` to render pages with headless Chromium via Playwright.
- **Sitemap seeding**: Pass `--use-sitemap` to load URLs from `/sitemap.xml`.
- **Structured logs**: Writes `pages.jsonl`, `files.jsonl`, and `manifest.json` for downstream search, indexing, or RAG pipelines.

## Usage

```powershell
# Basic crawl (saves to ./scraped_data/<domain>/)
python scrape.py https://example.com

# Crawl up to 500 pages, include sitemap, and save raw HTML
python scrape.py https://example.com --max-pages 500 --use-sitemap --save-html

# JavaScript-heavy / React / Next.js site
python scrape.py https://example.com --js --max-pages 100

# Save to a specific folder and also download images
python scrape.py https://example.com -o ./scraped_data/my_site --download-images
```

## Output Structure

```text
scraped_data/<domain>/
  manifest.json      # Run configuration, stats, and any errors
  pages.jsonl        # Metadata for every crawled page
  files.jsonl        # Metadata for every downloaded PDF/doc/image
  pages/             # Extracted .txt and .md for each HTML page
  pdfs/              # Downloaded PDFs + extracted .txt companions
  docs/              # Downloaded office/data files + extracted .txt
  raw_html/          # (Optional --save-html) raw HTML files
  images/            # (Optional --download-images) downloaded images
```
