import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';

const outputDir = resolve(process.argv[2] || 'market-data');
const backfillArg = process.argv[3] || '0';
const instrumentPath = resolve(process.argv[4] || 'market-data/instruments.json');
const backfillDays = Number(backfillArg.replace(/^--backfill-days=/, ''));
if (!Number.isInteger(backfillDays) || backfillDays < 0 || backfillDays > 366) {
  throw new Error('Backfill days must be an integer from 0 to 366.');
}

function numberOrNull(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const normalized = String(value).replaceAll(',', '').trim();
  if (!normalized || normalized === '-' || normalized === '--' || normalized === '----') return null;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function textValue(value) {
  return String(value ?? '').replaceAll('\u3000', '').replace(/<[^>]*>/g, '').trim();
}

function firstValue(row, keys) {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null && row[key] !== '') return row[key];
  return null;
}

function symbolOf(row) {
  return textValue(firstValue(row, ['公司代號', 'SecuritiesCompanyCode', '證券代號', '代號', 'Code'])).toUpperCase();
}

async function fetchJson(url, label, attempts = 3) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TaiwanStockAdvisor/2.0; public exchange data)' },
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) throw new Error(`${label} returned HTTP ${response.status}`);
      const payload = await response.json();
      if (!Array.isArray(payload) || payload.length === 0) throw new Error(`${label} returned no records`);
      return payload;
    } catch (error) {
      lastError = error;
      if (attempt + 1 < attempts) await new Promise((resolveDelay) => setTimeout(resolveDelay, 500 * (attempt + 1)));
    }
  }
  throw lastError;
}

function periodOf(row) {
  const yearValue = textValue(firstValue(row, ['年度', 'Year']));
  const quarterValue = textValue(firstValue(row, ['季別', 'Season']));
  const year = Number(yearValue);
  const quarter = Number(quarterValue);
  if (!Number.isFinite(year) || !Number.isFinite(quarter)) return null;
  return { year: year < 1911 ? year + 1911 : year, quarter, label: `${year < 1911 ? year + 1911 : year}Q${quarter}` };
}

function monthPeriod(row) {
  const raw = textValue(row['資料年月']);
  const match = raw.match(/^(\d{3})(\d{2})$/);
  if (!match) return null;
  return `${Number(match[1]) + 1911}-${match[2]}`;
}

function parseDailyTable(payload, market) {
  let rows = [];
  if (market === 'TWSE') {
    const table = payload.tables?.find((entry) => String(entry.title || '').includes('每日收盤行情'));
    if (!table) return rows;
    const fields = table.fields.map((field) => textValue(field));
    const index = (name) => fields.indexOf(name);
    for (const row of table.data || []) {
      const symbol = textValue(row[index('證券代號')]);
      const bar = normalizeBar({
        date: payload.date,
        open: row[index('開盤價')], high: row[index('最高價')], low: row[index('最低價')],
        close: row[index('收盤價')], volume: row[index('成交股數')]
      });
      if (symbol && bar) rows.push([symbol, bar]);
    }
  } else {
    const table = payload.tables?.[0];
    if (!table || !Array.isArray(table.fields)) return rows;
    const fields = table.fields.map((field) => textValue(field));
    const indexLike = (pattern) => fields.findIndex((field) => pattern.test(field));
    const col = {
      symbol: indexLike(/^代號$/), open: indexLike(/^開盤/), high: indexLike(/^最高/), low: indexLike(/^最低/),
      close: indexLike(/^收盤/), volume: indexLike(/^成交股數/)
    };
    for (const row of table.data || []) {
      const symbol = textValue(row[col.symbol]);
      const bar = normalizeBar({
        date: payload.date,
        open: row[col.open], high: row[col.high], low: row[col.low], close: row[col.close], volume: row[col.volume]
      });
      if (symbol && bar) rows.push([symbol, bar]);
    }
  }
  return rows;
}

function normalizeBar(source) {
  const close = numberOrNull(source.close);
  if (!Number.isFinite(close) || close <= 0) return null;
  const dateRaw = String(source.date || '').replaceAll('/', '').replaceAll('-', '');
  let date = String(source.date || '');
  if (/^\d{8}$/.test(dateRaw)) date = `${dateRaw.slice(0, 4)}-${dateRaw.slice(4, 6)}-${dateRaw.slice(6, 8)}`;
  else if (/^\d{7}$/.test(dateRaw)) date = `${Number(dateRaw.slice(0, 3)) + 1911}-${dateRaw.slice(3, 5)}-${dateRaw.slice(5, 7)}`;
  return {
    date,
    open: numberOrNull(source.open),
    high: numberOrNull(source.high),
    low: numberOrNull(source.low),
    close,
    volume: numberOrNull(source.volume)
  };
}

function recentMonths(endDate, count = 9) {
  const [year, month] = endDate.split('-').map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    return `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  }).reverse();
}

async function fetchIndexMonth(market, month) {
  const endpoint = market === 'taiex'
    ? new URL('https://www.twse.com.tw/rwd/zh/TAIEX/MI_5MINS_HIST')
    : new URL('https://www.tpex.org.tw/www/zh-tw/indexInfo/inx');
  const tpexMonth = `${Number(month.slice(0, 4)) - 1911}/${month.slice(4)}`;
  endpoint.searchParams.set('date', market === 'taiex' ? `${month}01` : tpexMonth);
  endpoint.searchParams.set('response', 'json');
  const response = await fetch(endpoint, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TaiwanStockAdvisor/2.0; public exchange data)' },
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error(`${market} index ${month} returned HTTP ${response.status}`);
  const payload = await response.json();
  const rows = market === 'taiex' ? payload.data : payload.tables?.[0]?.data;
  if (!['OK', 'ok'].includes(payload.stat) || !Array.isArray(rows)) {
    throw new Error(`${market} index ${month} returned no daily records`);
  }
  return rows.map((row) => normalizeBar({
    date: row[0], open: row[1], high: row[2], low: row[3], close: row[4]
  })).filter(Boolean);
}

function getTaipeiDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function dateRange(endDate, days) {
  const output = [];
  const current = new Date(`${endDate}T12:00:00Z`);
  current.setUTCDate(current.getUTCDate() - days + 1);
  const final = new Date(`${endDate}T12:00:00Z`);
  while (current <= final) {
    const weekday = current.getUTCDay();
    if (weekday > 0 && weekday < 6) output.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return output;
}

function datedUrl(market, date) {
  if (market === 'TWSE') {
    const endpoint = new URL('https://www.twse.com.tw/rwd/zh/afterTrading/MI_INDEX');
    endpoint.searchParams.set('date', date.replaceAll('-', ''));
    endpoint.searchParams.set('type', 'ALLBUT0999');
    endpoint.searchParams.set('response', 'json');
    return endpoint;
  }
  const endpoint = new URL('https://www.tpex.org.tw/www/zh-tw/afterTrading/otc');
  endpoint.searchParams.set('date', date.replaceAll('-', '/'));
  endpoint.searchParams.set('type', 'EW');
  endpoint.searchParams.set('response', 'json');
  return endpoint;
}

async function fetchDay(market, date) {
  const url = datedUrl(market, date);
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TaiwanStockAdvisor/2.0; public exchange data)' },
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) throw new Error(`${market} ${date} returned HTTP ${response.status}`);
    const payload = await response.json();
    return parseDailyTable(payload, market);
  } catch (error) {
    console.warn(`Daily history unavailable for ${market} ${date}: ${error.message}`);
    return [];
  }
}

function ema(values, period) {
  if (!values.length) return [];
  const alpha = 2 / (period + 1);
  const output = [values[0]];
  for (let index = 1; index < values.length; index += 1) output.push(values[index] * alpha + output[index - 1] * (1 - alpha));
  return output;
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function standardDeviation(values) {
  if (values.length < 2) return null;
  const mean = average(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1));
}

function calculateTechnical(bars) {
  const closes = bars.map((bar) => bar.close);
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macdLine = closes.map((_, index) => ema12[index] - ema26[index]);
  const signalLine = ema(macdLine, 9);
  let k = 50;
  let d = 50;
  let latestK = null;
  let latestD = null;
  for (let index = 0; index < bars.length; index += 1) {
    if (index < 8) continue;
    const window = bars.slice(index - 8, index + 1);
    const highest = Math.max(...window.map((bar) => bar.high ?? bar.close));
    const lowest = Math.min(...window.map((bar) => bar.low ?? bar.close));
    const rsv = highest === lowest ? 50 : ((bars[index].close - lowest) / (highest - lowest)) * 100;
    k = (2 * k + rsv) / 3;
    d = (2 * d + k) / 3;
    latestK = k;
    latestD = d;
  }
  const current = bars.at(-1) || null;
  const previous = bars.at(-2) || null;
  const last5 = bars.slice(-5);
  const prior5Volumes = bars.slice(-6, -1).map((bar) => bar.volume).filter(Number.isFinite);
  const prior20Volumes = bars.slice(-21, -1).map((bar) => bar.volume).filter(Number.isFinite);
  const last20 = bars.slice(-20);
  const macdHistogram = macdLine.length ? macdLine.at(-1) - signalLine.at(-1) : null;
  const averageVolume5 = prior5Volumes.length === 5 ? average(prior5Volumes) : null;
  const averageVolume20 = prior20Volumes.length === 20 ? average(prior20Volumes) : null;
  const volumeRatio5 = current && averageVolume5 > 0 && Number.isFinite(current.volume) ? current.volume / averageVolume5 : null;
  const volumeRatio20 = current && averageVolume20 > 0 && Number.isFinite(current.volume) ? current.volume / averageVolume20 : null;
  const prior60Volumes = bars.slice(-61, -1).map((bar) => bar.volume).filter(Number.isFinite);
  const volumePercentile60 = current?.volume != null && prior60Volumes.length === 60
    ? prior60Volumes.filter((volume) => volume <= current.volume).length / prior60Volumes.length
    : null;
  const dailyReturns = bars.slice(1).map((bar, index) => {
    const previousClose = bars[index].close;
    return previousClose > 0 ? ((bar.close - previousClose) / previousClose) * 100 : null;
  }).filter(Number.isFinite);
  const recentReturns = dailyReturns.slice(-20);
  const previousReturns = dailyReturns.slice(-40, -20);
  const realizedVolatility20 = recentReturns.length === 20 ? standardDeviation(recentReturns) : null;
  const previousRealizedVolatility20 = previousReturns.length === 20 ? standardDeviation(previousReturns) : null;
  const downMoves = recentReturns.filter((value) => value < 0).map(Math.abs);
  const upMoves = recentReturns.filter((value) => value > 0);
  const averageDownMove20 = downMoves.length ? average(downMoves) : null;
  const averageUpMove20 = upMoves.length ? average(upMoves) : null;
  const volatilityChangeRatio = realizedVolatility20 !== null && previousRealizedVolatility20 > 0
    ? realizedVolatility20 / previousRealizedVolatility20
    : null;
  const volumeSignal = volumeRatio5 !== null && volumeRatio20 !== null
    ? volumeRatio5 >= 1 && volumeRatio20 >= 1 ? 'above'
      : volumeRatio5 < 1 && volumeRatio20 < 1 ? 'below'
        : 'mixed'
    : null;
  return {
    asOf: current?.date || null,
    samples: bars.length,
    close: current?.close ?? null,
    changePercent: current && previous ? ((current.close - previous.close) / previous.close) * 100 : null,
    sma5: bars.length >= 5 ? average(last5.map((bar) => bar.close)) : null,
    sma20: bars.length >= 20 ? average(last20.map((bar) => bar.close)) : null,
    kd: bars.length >= 9 ? { k: latestK, d: latestD, direction: latestK >= latestD ? 'golden' : 'death' } : null,
    macd: bars.length >= 35 ? { line: macdLine.at(-1), signal: signalLine.at(-1), histogram: macdHistogram, direction: macdHistogram >= 0 ? 'positive' : 'negative' } : null,
    volume: current?.volume ?? null,
    averageVolume5,
    averageVolume20,
    volumeRatio: volumeRatio5,
    volumeRatio5,
    volumeRatio20,
    volumePercentile60,
    volumeSignal,
    realizedVolatility20,
    previousRealizedVolatility20,
    volatilityChangeRatio,
    downDays20: downMoves.length,
    upDays20: upMoves.length,
    averageDownMove20,
    averageUpMove20,
    series: bars.slice(-60).map(({ date, open, high, low, close, volume }) => ({ date, open, high, low, close, volume }))
  };
}

function latestBySymbol(records, keyFn) {
  const output = new Map();
  for (const row of records) {
    const symbol = symbolOf(row);
    if (!symbol) continue;
    const current = output.get(symbol);
    const nextPeriod = keyFn(row);
    if (!current || nextPeriod >= current.period) output.set(symbol, { period: nextPeriod, row });
  }
  return new Map([...output].map(([symbol, value]) => [symbol, value.row]));
}

function combineQuarterStatements(records) {
  const output = new Map();
  for (const row of records) {
    const symbol = symbolOf(row);
    const period = periodOf(row);
    if (!symbol || !period) continue;
    const current = output.get(symbol);
    if (!current || period.label > current.period) {
      output.set(symbol, { period: period.label, row: { ...row }, periodInfo: period });
    } else if (period.label === current.period) {
      // The exchange publishes separate statement variants for financial,
      // insurance, securities and general companies. Merge populated fields
      // for the same quarter instead of letting the last endpoint erase them.
      for (const [key, value] of Object.entries(row)) {
        if (current.row[key] === undefined || current.row[key] === null || current.row[key] === '') {
          if (value !== undefined && value !== null && value !== '') current.row[key] = value;
        }
      }
    }
  }
  return output;
}

async function mapConcurrent(items, concurrency, handler) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      await handler(items[index], index);
    }
  }));
}

const [directory, seriesSnapshot, indexSnapshot] = await Promise.all([
  readFile(instrumentPath, 'utf8').then(JSON.parse),
  readFile(join(outputDir, 'market-series.json'), 'utf8').then(JSON.parse).catch(() => ({ series: {} })),
  readFile(join(outputDir, 'market-indices.json'), 'utf8').then(JSON.parse).catch(() => ({ indices: {} }))
]);
const allInstruments = directory.instruments || [];
const liveSymbols = new Set(allInstruments.map((item) => item.id));
const series = seriesSnapshot.series || {};
for (const symbol of Object.keys(series)) if (!liveSymbols.has(symbol)) delete series[symbol];

const endDate = getTaipeiDate();
let marketDays = [];
if (backfillDays > 0) {
  marketDays = dateRange(endDate, backfillDays);
} else {
  marketDays = [endDate];
}

for (let dayIndex = 0; dayIndex < marketDays.length; dayIndex += 1) {
  const date = marketDays[dayIndex];
  const [twseBars, tpexBars] = await Promise.all([fetchDay('TWSE', date), fetchDay('TPEX', date)]);
  const daily = [...twseBars, ...tpexBars];
  if (daily.length) {
    for (const [symbol, bar] of daily) {
      if (!liveSymbols.has(symbol)) continue;
      const bars = series[symbol] || [];
      if (!bars.some((existing) => existing.date === bar.date)) bars.push(bar);
      else {
        const index = bars.findIndex((existing) => existing.date === bar.date);
        bars[index] = bar;
      }
      bars.sort((a, b) => a.date.localeCompare(b.date));
      series[symbol] = bars.slice(-120);
    }
  }
  if (backfillDays > 0 && dayIndex + 1 < marketDays.length) await new Promise((resolveDelay) => setTimeout(resolveDelay, 2500));
  if (backfillDays > 0 && dayIndex % 10 === 0) console.log(`History backfill ${dayIndex + 1}/${marketDays.length} weekdays, ${date}: ${daily.length} bars`);
}

const indexSeries = {
  taiex: new Map((indexSnapshot.indices?.taiex?.series || []).map((bar) => [bar.date, bar])),
  otc: new Map((indexSnapshot.indices?.otc?.series || []).map((bar) => [bar.date, bar]))
};
const indexMonthJobs = recentMonths(endDate).flatMap((month) => [
  ['taiex', month], ['otc', month]
]);
await mapConcurrent(indexMonthJobs, 4, async ([market, month]) => {
  try {
    for (const bar of await fetchIndexMonth(market, month)) indexSeries[market].set(bar.date, bar);
  } catch (error) {
    console.warn(`Index history unavailable for ${market} ${month}: ${error.message}`);
  }
});

const marketVolumes = { TWSE: new Map(), TPEX: new Map() };
const marketVolumeCounts = { TWSE: new Map(), TPEX: new Map() };
for (const instrument of allInstruments) {
  const exchange = instrument.exchange === 'TPEX' ? 'TPEX' : 'TWSE';
  for (const bar of series[instrument.id] || []) {
    if (!Number.isFinite(bar.volume) || bar.volume < 0) continue;
    marketVolumes[exchange].set(bar.date, (marketVolumes[exchange].get(bar.date) || 0) + bar.volume);
    marketVolumeCounts[exchange].set(bar.date, (marketVolumeCounts[exchange].get(bar.date) || 0) + 1);
  }
}
const indexMetadata = {
  taiex: { name: '加權指數', symbol: 'TAIEX', exchange: 'TWSE' },
  otc: { name: '櫃買指數', symbol: 'TPEx Index', exchange: 'TPEX' }
};
const indexRecords = {};
for (const [key, metadata] of Object.entries(indexMetadata)) {
  const bars = [...indexSeries[key].values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-250);
  indexRecords[key] = {
    ...metadata,
    series: bars.map((bar) => {
      const volumeCount = marketVolumeCounts[metadata.exchange].get(bar.date) || 0;
      const minimumCount = metadata.exchange === 'TWSE' ? 400 : 300;
      return { ...bar, volume: volumeCount >= minimumCount ? marketVolumes[metadata.exchange].get(bar.date) : null };
    })
  };
}

const [twseRevenue, tpexRevenue, twseRatios, tpexRatios] = await Promise.all([
  fetchJson('https://openapi.twse.com.tw/v1/opendata/t187ap05_L', 'TWSE monthly revenue'),
  fetchJson('https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap05_O', 'TPEx monthly revenue'),
  fetchJson('https://openapi.twse.com.tw/v1/exchangeReport/BWIBBU_ALL', 'TWSE valuation'),
  fetchJson('https://www.tpex.org.tw/openapi/v1/tpex_mainboard_peratio_analysis', 'TPEx valuation')
]);
const incomeEndpoints = ['basi', 'bd', 'ci', 'fh', 'ins', 'mim'].flatMap((variant) => [
  [`TWSE quarterly income ${variant}`, `https://openapi.twse.com.tw/v1/opendata/t187ap06_L_${variant}`],
  [`TPEx quarterly income ${variant}`, `https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap06_O_${variant}`]
]);
const incomeGroups = new Array(incomeEndpoints.length);
await mapConcurrent(incomeEndpoints, 4, async ([label, url], index) => {
  incomeGroups[index] = await fetchJson(url, label);
});

const revenueRows = [...twseRevenue, ...tpexRevenue];
const revenueBySymbol = latestBySymbol(revenueRows, (row) => monthPeriod(row) || '');
const valuationRows = [...twseRatios, ...tpexRatios];
const valuationBySymbol = latestBySymbol(valuationRows, (row) => textValue(firstValue(row, ['Date', '出表日期'])) || '');
const incomeRows = incomeGroups.flat();
const earningsBySymbol = combineQuarterStatements(incomeRows);
const records = {};

for (const instrument of allInstruments) {
  const symbol = instrument.id;
  if (instrument.type === 'etf') {
    records[symbol] = {
      type: 'etf',
      exchange: instrument.exchange,
      fundType: instrument.fundType || '',
      trackingIndex: instrument.trackingIndex || '',
      listingDate: instrument.listingDate || '',
      foreignExposure: instrument.foreignExposure || '',
      valuation: null,
      revenue: null,
      earnings: null
    };
    continue;
  }
  const revenueRow = revenueBySymbol.get(symbol);
  const earningsItem = earningsBySymbol.get(symbol);
  const earningsRow = earningsItem?.row;
  const valuationRow = valuationBySymbol.get(symbol);
  const revenuePeriod = revenueRow ? monthPeriod(revenueRow) : null;
  const profitRaw = firstValue(earningsRow || {}, ['本期稅後淨利（淨損）', '本期稅後純益（純損）', '繼續營業單位本期稅後淨利（淨損）', '繼續營業單位本期純益（純損）', '本期淨利（淨損）', '繼續營業單位本期淨利（淨損）', '繼續營業單位本期純益（純損）', '淨利（損）歸屬於母公司業主', '淨收益']);
  const operatingRaw = firstValue(earningsRow || {}, ['營業利益（損失）', '營業利益']);
  const revenueBaseRaw = firstValue(earningsRow || {}, ['營業收入', '收入', '淨收益']);
  const revenueValue = numberOrNull(revenueRow?.['營業收入-當月營收']);
  const earnings = earningsRow ? {
    period: earningsItem.period,
    year: earningsItem.periodInfo.year,
    quarter: earningsItem.periodInfo.quarter,
    eps: numberOrNull(firstValue(earningsRow, ['基本每股盈餘（元）', '基本每股盈餘 (元)', '基本每股盈餘（新臺幣元）'])),
    netIncomeThousand: numberOrNull(profitRaw),
    operatingIncomeThousand: numberOrNull(operatingRaw),
    reportedRevenueThousand: numberOrNull(revenueBaseRaw)
  } : null;
  const ratiosAsOf = valuationRow ? textValue(firstValue(valuationRow, ['Date', '出表日期'])) : null;
  records[symbol] = {
    type: 'stock',
    exchange: instrument.exchange,
    sector: instrument.sector,
    revenue: revenueRow ? {
      period: revenuePeriod,
      monthlyThousand: revenueValue,
      monthOverMonthPercent: numberOrNull(revenueRow['營業收入-上月比較增減(%)']),
      yearOverYearPercent: numberOrNull(revenueRow['營業收入-去年同月增減(%)']),
      yearToDateThousand: numberOrNull(revenueRow['累計營業收入-當月累計營收']),
      yearToDateYoYPercent: numberOrNull(revenueRow['累計營業收入-前期比較增減(%)'])
    } : null,
    earnings,
    valuation: valuationRow ? {
      asOf: ratiosAsOf,
      pe: numberOrNull(firstValue(valuationRow, ['PEratio', 'PriceEarningRatio'])),
      pb: numberOrNull(firstValue(valuationRow, ['PBratio', 'PriceBookRatio'])),
      dividendYieldPercent: numberOrNull(firstValue(valuationRow, ['DividendYield', 'YieldRatio'])),
      dividendPerShare: numberOrNull(valuationRow['DividendPerShare'])
    } : null
  };
}

const technical = {};
let fullTechnicalCount = 0;
for (const instrument of allInstruments) {
  const symbol = instrument.id;
  const result = calculateTechnical(series[symbol] || []);
  if (result.macd && result.kd && result.sma20 !== null) fullTechnicalCount += 1;
  technical[symbol] = result;
}

const updatedAt = new Date().toISOString();
const fundamentalSnapshot = {
  version: 1,
  source: 'TWSE OpenAPI、TPEx OpenAPI 公開財務與估值資料',
  updatedAt,
  coverage: {
    instruments: allInstruments.length,
    stocks: allInstruments.filter((item) => item.type === 'stock').length,
    revenue: Object.values(records).filter((item) => item.type === 'stock' && item.revenue).length,
    earnings: Object.values(records).filter((item) => item.type === 'stock' && item.earnings).length,
    valuation: Object.values(records).filter((item) => item.type === 'stock' && item.valuation).length,
    etfs: allInstruments.filter((item) => item.type === 'etf').length
  },
  instruments: records
};
const seriesOutput = { version: 1, source: 'TWSE MI_INDEX、TPEx afterTrading/otc 官方日收盤資料', updatedAt, series };
const indexOutput = {
  version: 1,
  source: 'TWSE 發行量加權指數、TPEx 櫃買指數官方日資料；VOL 為同市場公開標的成交股數加總',
  updatedAt,
  coverage: Object.fromEntries(Object.entries(indexRecords).map(([key, index]) => [key, index.series.length])),
  indices: indexRecords
};
const technicalOutput = {
  version: 1,
  source: '依官方日收盤資料計算：KD、MACD、SMA、成交量',
  updatedAt,
  coverage: { instruments: allInstruments.length, withHistory: Object.keys(series).length, full: fullTechnicalCount },
  instruments: technical
};

await mkdir(outputDir, { recursive: true });
await Promise.all([
  writeFile(join(outputDir, 'market-fundamentals.json'), `${JSON.stringify(fundamentalSnapshot)}\n`, 'utf8'),
  writeFile(join(outputDir, 'market-series.json'), `${JSON.stringify(seriesOutput)}\n`, 'utf8'),
  writeFile(join(outputDir, 'market-indices.json'), `${JSON.stringify(indexOutput)}\n`, 'utf8'),
  writeFile(join(outputDir, 'market-technical.json'), `${JSON.stringify(technicalOutput)}\n`, 'utf8')
]);
console.log(`Analysis feeds refreshed: revenue ${fundamentalSnapshot.coverage.revenue}/${fundamentalSnapshot.coverage.stocks}, earnings ${fundamentalSnapshot.coverage.earnings}, valuation ${fundamentalSnapshot.coverage.valuation}, technical full ${fullTechnicalCount}/${Object.keys(technical).length}, index history ${indexRecords.taiex.series.length}/${indexRecords.otc.series.length}`);
