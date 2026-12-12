import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const outputPath = resolve(process.argv[2] || 'market-data/market-news.json');
const feeds = [
  { category: 'market', query: '台股 OR 台灣股市 OR 台灣加權指數 when:7d' },
  { category: 'company', query: '台股 個股 公司 新聞 when:7d' },
  { category: 'etf', query: '台灣 ETF OR 台股 ETF when:7d' }
];
const MAX_AGE_DAYS = 14;
const MAX_ITEMS_PER_FEED = 25;

function decodeXml(value) {
  return String(value || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([\da-f]{1,6});/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&apos;', "'")
    .replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>')
    .replace(/&nbsp;|&#160;/gi, ' ').replace(/&rsquo;/gi, '’').replace(/&lsquo;/gi, '‘')
    .replace(/&rdquo;/gi, '”').replace(/&ldquo;/gi, '“');
}

function textTag(xml, name) {
  const match = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return match ? decodeXml(match[1]).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

function parseItems(xml, category) {
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].flatMap(([, item]) => {
    const title = textTag(item, 'title');
    const url = safeUrl(textTag(item, 'link'));
    const publishedAt = new Date(textTag(item, 'pubDate'));
    if (!title || !url || Number.isNaN(publishedAt.valueOf())) return [];
    if (Date.now() - publishedAt.valueOf() > MAX_AGE_DAYS * 24 * 60 * 60 * 1000) return [];
    const source = textTag(item, 'source') || '新聞來源';
    const summary = textTag(item, 'description').slice(0, 360);
    return [{ title, url, publishedAt: publishedAt.toISOString(), source, summary, category }];
  });
}

async function fetchFeed(feed) {
  const url = new URL('https://news.google.com/rss/search');
  url.searchParams.set('q', feed.query);
  url.searchParams.set('hl', 'zh-TW');
  url.searchParams.set('gl', 'TW');
  url.searchParams.set('ceid', 'TW:zh-Hant');
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TaiwanStockResearch/1.0)', Accept: 'application/rss+xml,application/xml' },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`Google News RSS (${feed.category}) returned HTTP ${response.status}`);
  const items = parseItems(await response.text(), feed.category).slice(0, MAX_ITEMS_PER_FEED);
  if (!items.length) throw new Error(`Google News RSS (${feed.category}) returned no recent items`);
  return items;
}

const results = await Promise.allSettled(feeds.map(fetchFeed));
const successfulFeeds = results.filter(result => result.status === 'fulfilled');
if (!successfulFeeds.length) throw new Error('All Taiwan stock news feeds failed; keeping the existing cache.');

const categoryPriority = { market: 1, company: 2, etf: 3 };
const unique = new Map();
for (const result of successfulFeeds) {
  for (const item of result.value) {
    const previous = unique.get(item.url);
    if (!previous || categoryPriority[item.category] > categoryPriority[previous.category]) unique.set(item.url, item);
  }
}
const items = [...unique.values()]
  .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  .slice(0, 60);

let previous = null;
try { previous = JSON.parse(await readFile(outputPath, 'utf8')); } catch {}
if (!items.length && previous?.items?.length) throw new Error('The latest feed was empty; keeping the existing news cache.');

const content = {
  source: 'Google News RSS',
  sourceNote: '聚合新聞媒體公開報導，請以原文與公告為準。',
  coverage: Object.fromEntries(feeds.map(feed => [feed.category, results.find(result => result.status === 'fulfilled' && result.value[0]?.category === feed.category)?.value.length || 0])),
  items
};
const previousContent = previous ? { source: previous.source, sourceNote: previous.sourceNote, coverage: previous.coverage, items: previous.items } : null;
const unchanged = JSON.stringify(previousContent) === JSON.stringify(content);
const snapshot = { updatedAt: unchanged ? previous.updatedAt : new Date().toISOString(), ...content };
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`${unchanged ? 'News content is unchanged' : 'Saved updated news'} (${items.length} items from ${successfulFeeds.length}/${feeds.length} RSS feeds) to ${outputPath}`);
for (const result of results) if (result.status === 'rejected') console.warn(result.reason.message);
