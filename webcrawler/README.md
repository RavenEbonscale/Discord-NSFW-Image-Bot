# Webcrawler

Simple JavaScript webcrawler (Node.js) included in the workspace.

Usage

From the `webcrawler` folder run:

```powershell
node index.js --seed=https://example.com --max=50 --concurrency=5 --out=results.json
```

Options:
- `--seed` (required): Seed URL to start crawling from.
- `--max`: Maximum pages to crawl (default 50).
- `--concurrency`: Number of pages to fetch in parallel per batch (default 5).
- `--out`: Output JSON file path (default `webcrawl-results.json`).
- `--sameDomain`: If set to `false`, crawler will follow external links (default: true).

Notes
- This is a simple educational crawler that does basic HTML fetching and link extraction via a regex. It does not implement robots.txt, rate-limiting, or respect crawl-delay headers. Use responsibly and avoid crawling sites you don't have permission to scrape.
