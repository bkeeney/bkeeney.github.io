// Reads the Substack RSS feed and writes data/posts.json for the Writing section.
// Usage: node scripts/update-posts.mjs
// Requires Node 18+ (built-in fetch). No dependencies.

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const FEED_URL = process.env.FEED_URL || 'https://openrss.org/feed/bkeeneybriefs.substack.com/feed';
const MAX_POSTS = 10;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'posts.json');

const decodeEntities = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  if (!m) return '';
  const raw = m[1].trim();
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return decodeEntities(cdata ? cdata[1] : raw).trim();
};

const stripHtml = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const res = await fetch(FEED_URL, {
  headers: {
    'user-agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.8',
  },
});
if (!res.ok) {
  console.error(`Feed request failed: ${res.status} ${res.statusText}`);
  process.exit(1);
}
const xml = await res.text();

const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
  .map((m) => {
    const item = m[1];
    const pub = tag(item, 'pubDate');
    const date = pub ? new Date(pub) : null;
    let summary = stripHtml(tag(item, 'description'));
    if (summary.length > 220) summary = summary.slice(0, 217).trimEnd() + '...';
    return {
      title: tag(item, 'title'),
      url: tag(item, 'link'),
      date: date && !isNaN(date) ? date.toISOString().slice(0, 10) : '',
      summary,
    };
  })
  .filter((p) => p.title && p.url)
  .slice(0, MAX_POSTS);

if (posts.length === 0) {
  console.error('No posts found in the feed; leaving data/posts.json unchanged.');
  process.exit(1);
}

await writeFile(OUT, JSON.stringify(posts, null, 2) + '\n');
console.log(`Wrote ${posts.length} posts to data/posts.json`);
