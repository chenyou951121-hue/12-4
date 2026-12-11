import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const outputPath = resolve(process.argv[2] || 'market-data/market-quotes.json');
const instrumentPath = resolve(process.argv[3] || 'market-data/instruments.json');
const MIS_BATCH_SIZE = 100;
const MIS_CONCURRENCY = 4;

function numberOrNull(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const normalized = String(value).replaceAll(',', '').trim();
  if (!normalized || normalized === '-' || normalized === '--' || normalized === '----') return null;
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
    open: numberOrNull(item.o),
    high: numberOrNull(item.h),
    low: numberOrNull(item.l),
    volume: numberOrNull(item.v),
    priceType,
    quoteTime: quoteTimestamp(item.d, priceTime) || new Date().toISOString(),
    stale: false
  };
}

async function readJson(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch { return null; }
}

function carryForward(previous, key) {
  const quote = previous?.[key];
  return quote && typeof quote === 'object' ? { ...quote, stale: true } : null;
}

async function fetchChannels(channels) {
  const endpoint = new URL('https://mis.twse.com.tw/stock/api/getStockInfo.jsp');
  endpoint.searchParams.set('ex_ch', channels.join('|'));
  endpoint.searchParams.set('json', '1');
  endpoint.searchParams.set('delay', '0');
  const response = await fetch(endpoint, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TaiwanMarketPrototype/2.0)' },
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error(`TWSE MIS returned HTTP ${response.status}`);
  const payload = await response.json();
  if (!Array.isArray(payload.msgArray)) throw new Error('TWSE MIS response did not contain quote records');
  return payload.msgArray;
}

async function mapConcurrent(items, concurrency, handler) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      try { results[index] = await handler(items[index], index); }
      catch (error) { results[index] = { error }; }
    }
  }));
  return results;
}

const [previous, directory] = await Promise.all([readJson(outputPath), readJson(instrumentPath)]);
const instruments = (directory?.instruments || []).filter((item) => item?.id && ['stock', 'etf'].includes(item.type));
if (instruments.length < 1500) throw new Error(`Instrument directory is missing or incomplete (${instruments.length} records): ${instrumentPath}`);

const batches = [];
for (let start = 0; start < instruments.length; start += MIS_BATCH_SIZE) {
  batches.push(instruments.slice(start, start + MIS_BATCH_SIZE));
}

const batchResults = await mapConcurrent(batches, MIS_CONCURRENCY, async (batch) => {
  const channels = batch.map((item) => `${item.exchange === 'TPEX' ? 'otc' : 'tse'}_${item.id}.tw`);
  const records = await fetchChannels(channels);
  return new Map(records.map((item) => [item.c, item]));
});

const indicesResult = await fetchChannels(['tse_t00.tw', 'otc_o00.tw']).catch((error) => ({ error }));
const indexRecords = indicesResult instanceof Array ? indicesResult : [];
const indexByCode = new Map(indexRecords.map((item) => [item.c, item]));
const quotes = {};
let freshCount = 0;
let freshQuoteCount = 0;
let requestFailures = 0;

for (let batchIndex = 0; batchIndex < batches.length; batchIndex += 1) {
  const batch = batches[batchIndex];
  const result = batchResults[batchIndex];
  if (result?.error) requestFailures += 1;
  const byCode = result instanceof Map ? result : new Map();
  for (const instrument of batch) {
    const parsed = parsePrice(byCode.get(instrument.id) || {});
    const quote = parsed || carryForward(previous?.quotes, instrument.id);
    if (parsed) { freshCount += 1; freshQuoteCount += 1; }
    if (quote) quotes[instrument.id] = quote;
  }
}

const indices = {};
for (const [key, code] of [['taiex', 't00'], ['otc', 'o00']]) {
  const parsed = parsePrice(indexByCode.get(code) || {}, true);
  if (parsed) freshCount += 1;
  indices[key] = parsed || carryForward(previous?.indices, key);
}
if (indicesResult.error) requestFailures += 1;

const targetCount = instruments.length + 2;
const status = freshCount === targetCount ? 'ok' : freshCount > 0 ? 'partial' : 'stale';
const checkedAt = new Date().toISOString();
const snapshot = {
  version: 2,
  source: 'TWSE MIS 公開行情（上市與上櫃證券）',
  status,
  updatedAt: freshCount > 0 ? checkedAt : (previous?.updatedAt || null),
  checkedAt,
  coverage: { target: targetCount, fresh: freshCount, carried: Object.keys(quotes).length - freshQuoteCount, requestFailures },
  quotes,
  indices
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(snapshot)}\n`, 'utf8');
console.log(`全市場行情快取：${status}，取得 ${freshCount}/${targetCount} 筆，失敗批次 ${requestFailures}，檔案 ${outputPath}`);
