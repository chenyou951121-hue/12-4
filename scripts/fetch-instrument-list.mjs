import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const outputPath = resolve(process.argv[2] || 'market-data/instruments.json');
const sources = [
  {
    exchange: 'TWSE',
    url: 'https://openapi.twse.com.tw/v1/opendata/t187ap03_L',
    code: '公司代號',
    name: '公司簡稱',
    fullName: '公司名稱',
    industry: '產業別'
  },
  {
    exchange: 'TPEX',
    url: 'https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap03_O',
    code: 'SecuritiesCompanyCode',
    name: 'CompanyAbbreviation',
    fullName: 'CompanyName',
    industry: 'SecuritiesIndustryCode'
  }
];

const industryGroups = {
  technology: new Set(['24', '25', '26', '27', '28', '29', '30', '31', '36']),
  finance: new Set(['17']),
  transport: new Set(['15']),
  healthcare: new Set(['07', '22']),
  industry: new Set(['01', '03', '04', '05', '06', '08', '09', '10', '11', '12', '19', '20', '21']),
  consumer: new Set(['02', '16', '18', '32', '33', '37', '38']),
  property: new Set(['14']),
  energy: new Set(['23', '35'])
};

const industryNames = {
  technology: '科技電子',
  finance: '金融保險',
  transport: '航運運輸',
  healthcare: '生技醫療',
  industry: '傳統製造與原物料',
  consumer: '民生消費與服務',
  property: '建設與資產',
  energy: '能源與公用事業'
};

function normalizeSymbol(value) {
  return String(value ?? '').replaceAll('\u3000', '').trim().toUpperCase();
}

function plainText(value) {
  return String(value ?? '').replaceAll('\u3000', '').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code) => {
    if (code[0] === '#') {
      const point = code[1].toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : entity;
    }
    return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[code.toLowerCase()] ?? entity;
  }).trim();
}

function gregorianDate(value) {
  const raw = String(value ?? '').replace(/\D/g, '');
  const match = raw.match(/^(\d{3})(\d{2})(\d{2})$/);
  if (match) return `${Number(match[1]) + 1911}-${match[2]}-${match[3]}`;
  const western = raw.match(/^(\d{4})(\d{2})(\d{2})$/);
  return western ? `${western[1]}-${western[2]}-${western[3]}` : plainText(value);
}

function groupName(industryCode) {
  const code = String(industryCode ?? '').trim().padStart(2, '0');
  for (const [group, codes] of Object.entries(industryGroups)) {
    if (codes.has(code)) return industryNames[group];
  }
  return '其他產業';
}

function etfSector(name, fundType) {
  const text = `${name} ${fundType}`;
  if (/債|固定收益|公債|公司債/.test(text)) return '債券型 ETF';
  if (/高息|高股息|股利|收益/.test(text)) return '高股息 ETF';
  if (/臺灣50|台灣50|大盤|市值|指數|標普|S&P|NASDAQ|納斯達克|全球/.test(text)) return '市值型 ETF';
  return '產業主題 ETF';
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'TaiwanStockAdvisor/1.0 (public exchange listings)' },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`Listing source returned HTTP ${response.status}: ${url}`);
  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) throw new Error(`Listing source returned no records: ${url}`);
  return data;
}

const listings = await Promise.all(sources.map(async (source) => ({ source, rows: await fetchJson(source.url) })));
const bySymbol = new Map();

for (const { source, rows } of listings) {
  for (const row of rows) {
    const symbol = normalizeSymbol(row[source.code]);
    const name = plainText(row[source.name] || row[source.fullName]);
    if (!/^[0-9A-Z.-]{4,8}$/.test(symbol) || !name) continue;
    bySymbol.set(symbol, {
      id: symbol,
      name,
      type: 'stock',
      exchange: source.exchange,
      sector: groupName(row[source.industry]),
      industryCode: String(row[source.industry] ?? '').trim(),
      listingName: plainText(row[source.fullName] || name)
    });
  }
}

const funds = await fetchJson('https://openapi.twse.com.tw/v1/opendata/t187ap47_L');
for (const row of funds) {
  const symbol = normalizeSymbol(row['基金代號']);
  const name = plainText(row['基金簡稱'] || row['基金中文名稱']);
  if (!/^[0-9A-Z.-]{4,8}$/.test(symbol) || !name) continue;
  bySymbol.set(symbol, {
    id: symbol,
    name,
    type: 'etf',
    exchange: 'TWSE',
    sector: etfSector(name, row['基金類型']),
    fundType: plainText(row['基金類型']),
    trackingIndex: plainText(row['標的指數/追蹤指數名稱']),
    foreignExposure: plainText(row['是否包含國外成分股']),
    listingDate: gregorianDate(row['上市日期']),
    industryCode: '',
    listingName: plainText(row['基金中文名稱'] || name)
  });
}

const instruments = [...bySymbol.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
if (instruments.length < 1500) throw new Error(`Suspiciously small Taiwan listing (${instruments.length} records); refusing to replace the published list.`);

const snapshot = {
  version: 1,
  source: 'TWSE OpenAPI、TPEx OpenAPI',
  updatedAt: new Date().toISOString(),
  counts: {
    stocks: instruments.filter((item) => item.type === 'stock').length,
    etfs: instruments.filter((item) => item.type === 'etf').length,
    twseStocks: instruments.filter((item) => item.exchange === 'TWSE' && item.type === 'stock').length,
    tpexStocks: instruments.filter((item) => item.exchange === 'TPEX' && item.type === 'stock').length
  },
  instruments
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(snapshot)}\n`, 'utf8');
console.log(`Taiwan listing refreshed: ${snapshot.counts.stocks} stocks, ${snapshot.counts.etfs} ETFs (${outputPath})`);
