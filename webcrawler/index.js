#!/usr/bin/env node
const fs = require('fs');
const { URL } = require('url');

// Simple BFS webcrawler using built-in fetch (Node 18+)
// Usage: node index.js --seed=https://example.com --max=50 --concurrency=5 --out=results.json

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {};
  args.forEach(a => {
    const [k, v] = a.split('=');
    const key = k.replace(/^--/, '');
    opts[key] = v === undefined ? true : v;
  });
  return opts;
}

function normalizeUrl(href, base) {
  try {
    return new URL(href, base).toString();
  } catch (e) {
    return null;
  }
}

async function fetchHtml(url) {
  try {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return null;
    return await res.text();
  } catch (e) {
    return null;
  }
}

function extractLinks(html, base) {
  const links = new Set();
  // quick-and-dirty regex to find hrefs in anchor tags
  const re = /<a\s+(?:[^>]*?\s+)?href=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = m[1] || m[2] || m[3];
    if (!href) continue;
    const cleaned = href.split('#')[0].trim();
    if (!cleaned) continue;
    const nu = normalizeUrl(cleaned, base);
    if (nu) links.add(nu);
  }
  return Array.from(links);
}

async function crawl({ seed, maxPages = 50, concurrency = 5, sameDomain = true }) {
  const visited = new Set();
  const results = [];
  const queue = [];
  queue.push(seed);
  visited.add(seed);
  const origin = new URL(seed).origin;

  while (queue.length && results.length < maxPages) {
    const batch = queue.splice(0, concurrency);
    const jobs = batch.map(async (url) => {
      const html = await fetchHtml(url);
      const item = { url, title: null, links: [] };
      if (html) {
        // try to extract title
        const tMatch = /<title>([\s\S]*?)<\/title>/i.exec(html);
        if (tMatch) item.title = tMatch[1].trim();
        const links = extractLinks(html, url);
        item.links = links;
        for (const l of links) {
          if (visited.size >= maxPages) break;
          try {
            if (sameDomain && new URL(l).origin !== origin) continue;
          } catch (e) { continue; }
          if (!visited.has(l)) {
            visited.add(l);
            queue.push(l);
          }
        }
      }
      results.push(item);
    });
    await Promise.all(jobs);
  }

  return results.slice(0, maxPages);
}

async function main() {
  const opts = parseArgs();
  const seed = opts.seed || opts.s || process.env.SEED;
  if (!seed) {
    console.error('Usage: node index.js --seed=https://example.com [--max=50] [--concurrency=5] [--out=results.json]');
    process.exit(1);
  }
  const maxPages = parseInt(opts.max || opts.maxPages || opts.maxpages || opts.m || 50, 10);
  const concurrency = parseInt(opts.concurrency || opts.c || 5, 10);
  const out = opts.out || 'webcrawl-results.json';
  const sameDomain = (opts.sameDomain === undefined) ? true : (String(opts.sameDomain) !== 'false');

  console.log(`Starting crawl: seed=${seed} maxPages=${maxPages} concurrency=${concurrency} sameDomain=${sameDomain}`);
  const data = await crawl({ seed, maxPages, concurrency, sameDomain });
  fs.writeFileSync(out, JSON.stringify({ seed, generated: new Date().toISOString(), pages: data }, null, 2));
  console.log(`Saved ${data.length} pages to ${out}`);
}

if (require.main === module) main().catch(err => { console.error(err); process.exit(1); });
