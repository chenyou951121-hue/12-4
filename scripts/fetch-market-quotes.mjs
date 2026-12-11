import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const outputPath = resolve(process.argv[2] || 'market-data/market-quotes.json');
const symbols = ['2330', '2317', '2454', '0050', '00878', '006208'];
const channels = [
  ...symbols.map(symbol => `tse_${symbol}.tw`),
  'tse_t00.tw',
  'otc_o00.tw'
];
const endpoint = new URL('https://mis.twse.com.tw/stock/api/getStockInfo.jsp');
endpoint.searchParams.set('ex_ch', channels.join('|'));
endpoint.searchParams.set('json', '1');
endpoint.searchParams.set('delay', '0');

function numberOrNull(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const normalized = String(value).replaceAll(',', '').trim();
  if (!normalized || normalized === '-' || normalized === '--') return null;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function bestLevel(value) {
  return numberOrNull(String(value || '').split('_').find(Boolean));
}

function quoteTimestamp(date, time) {
  if (!/^\d{8}$/.test(date || '') || !/^\d{2}:\d{2}:\d{2}$/.test(time || '')) return null;
  return `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}T${time}+08:00`;
}

function parsePrice(item, isIndex = false) {
  const previousClose = numberOrNull(item.y);
  const tradePrice = numberOrNull(item.trade?.z);
  const reportedPrice = numberOrNull(item.z);
  let price = tradePrice ?? reportedPrice;
  let priceType = 'trade';
  let priceTime = tradePrice !== null ? item.trade?.t : (item.t || item['%']);

  if (price === null && !isIndex) {
    const bid = bestLevel(item.b);
    const ask = bestLevel(item.a);
    if (bid !== null && ask !== null && bid > 0 && ask >= bid) {
      price = (bid + ask) / 2;
      priceType = 'mid';
      priceTime = item.t || item['%'];
    }
  }
  if (price === null || price <= 0) return null;

  const change = previousClose === null ? null : price - previousClose;
  return {
    price,
    change,
    changePercent: previousClose ? (change / previousClose) * 100 : null,
    previousClose,
    priceType,
    quoteTime: quoteTimestamp(item.d, priceTime) || new Date().toISOString(),
    stale: false
  };
}

async function readPrevious() {
  try {
    return JSON.parse(await readFile(outputPath, 'utf8'));
  } catch {
    return null;
  }
}

function carryForward(previous, key) {
  const quote = previous?.[key];
  return quote && typeof quote === 'object' ? { ...quote, stale: true } : null;
}

const previous = await readPrevious();
const checkedAt = new Date().toISOString();
const response = await fetch(endpoint, {
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TaiwanMarketPrototype/1.0)' },
  signal: AbortSignal.timeout(20000)
});
if (!response.ok) throw new Error(`TWSE MIS returned HTTP ${response.status}`);

const payload = await response.json();
if (!Array.isArray(payload.msgArray)) throw new Error('TWSE MIS response did not contain quote records');

const byCode = new Map(payload.msgArray.map(item => [item.c, item]));
const quotes = {};
let freshQuoteCount = 0;
for (const symbol of symbols) {
  const current = byCode.get(symbol);
  const parsed = current ? parsePrice(current) : null;
  const quote = parsed || carryForward(previous?.quotes, symbol);
  if (parsed) freshQuoteCount += 1;
  if (quote) quotes[symbol] = quote;
}

const indices = {};
for (const [key, code] of [['taiex', 't00'], ['otc', 'o00']]) {
  const current = byCode.get(code);
  const parsed = current ? parsePrice(current, true) : null;
  if (parsed) freshQuoteCount += 1;
  indices[key] = parsed || carryForward(previous?.indices, key);
}

const freshCount = freshQuoteCount;
const status = freshCount === symbols.length + 2 ? 'ok' : freshCount > 0 ? 'partial' : 'stale';
const snapshot = {
  version: 1,
  source: 'TWSE MIS 公開行情',
  status,
  updatedAt: freshCount > 0 ? checkedAt : (previous?.updatedAt || null),
  checkedAt,
  quotes,
  indices
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.log(`行情快取已更新：${status}，取得 ${freshCount}/${symbols.length + 2} 筆，檔案 ${outputPath}`);
