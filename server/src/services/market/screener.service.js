import { roundTo } from './ratioEngine.service.js';

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
};

function cleanHtmlText(str = '') {
  return String(str)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&rsquo;|&#39;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseNumber(str) {
  if (str === null || str === undefined) return null;
  const cleaned = String(str).replace(/[₹,%+\s]/g, '').replace(/,/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '—') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseSectionTable(html, sectionId) {
  const secRegex = new RegExp(`<section id="${sectionId}"[\\s\\S]*?<\\/section>`, 'i');
  const secMatch = html.match(secRegex);
  if (!secMatch) return null;

  const tblMatch = secMatch[0].match(/<table[\s\S]*?<\/table>/i);
  if (!tblMatch) return null;

  const rows = [...tblMatch[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((tr) =>
    [...tr[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((cell) =>
      cleanHtmlText(cell[1])
    )
  );
  if (rows.length < 2) return null;

  const headers = rows[0].slice(1);
  const body = {};
  for (const row of rows.slice(1)) {
    const label = (row[0] || '').replace(/\s*\+\s*$/, '').trim();
    if (!label) continue;
    body[label.toLowerCase()] = row.slice(1);
  }
  return { headers, body };
}

function findRowValues(table, candidates) {
  if (!table) return [];
  const keys = Object.keys(table.body);
  for (const cand of candidates) {
    const exact = keys.find((k) => k === cand);
    if (exact) return table.body[exact];
    const partial = keys.find((k) => k.includes(cand));
    if (partial) return table.body[partial];
  }
  return [];
}

function parseTopRatios(html) {
  const ratios = {};
  const matches = [
    ...html.matchAll(
      /<li class="flex flex-space-between"[^>]*>[\s\S]*?<span class="name">\s*([\s\S]*?)\s*<\/span>[\s\S]*?<span class="nowrap value">([\s\S]*?)<\/span>/gi
    ),
  ];

  for (const m of matches) {
    const name = cleanHtmlText(m[1]).toLowerCase();
    const rawVal = cleanHtmlText(m[2]);

    if (name.includes('market cap')) ratios.marketCapCr = parseNumber(rawVal);
    else if (name.includes('current price')) ratios.currentPrice = parseNumber(rawVal);
    else if (name.includes('high / low')) {
      const nums = rawVal.split('/').map((p) => parseNumber(p));
      if (nums[0] !== null) ratios.high52W = nums[0];
      if (nums[1] !== null) ratios.low52W = nums[1];
    } else if (name.includes('stock p/e')) ratios.peRatio = parseNumber(rawVal);
    else if (name.includes('book value')) ratios.bookValue = parseNumber(rawVal);
    else if (name.includes('dividend yield')) ratios.dividendYieldPct = parseNumber(rawVal);
    else if (name === 'roce') ratios.rocePct = parseNumber(rawVal);
    else if (name === 'roe') ratios.roePct = parseNumber(rawVal);
    else if (name.includes('face value')) ratios.faceValue = parseNumber(rawVal);
  }
  return ratios;
}

function parseMetaInfo(html) {
  const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const companyName = titleMatch ? cleanHtmlText(titleMatch[1]) : null;

  const aboutMatch = html.match(
    /<div class="sub show-more-box about"[\s\S]*?<p>([\s\S]*?)<\/p>/i
  );
  const about = aboutMatch ? cleanHtmlText(aboutMatch[1]) : '';

  const sectorLinks = [
    ...html.matchAll(/<a[^>]*href="\/market\/[^"]*"[^>]*>([\s\S]*?)<\/a>/gi),
  ].map((m) => cleanHtmlText(m[1]));

  return {
    companyName,
    about,
    sector: sectorLinks[0] || '',
    industry: sectorLinks[1] || '',
  };
}

function parsePeriodToEndDate(periodLabel) {
  const match = String(periodLabel || '').match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i);
  if (!match) return null;
  const monthMap = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  };
  const mm = monthMap[match[1].toLowerCase()];
  return `${match[2]}-${mm}-28`;
}

export async function searchScreenerStocks(query) {
  if (!query || !String(query).trim()) return [];
  try {
    const res = await fetch(
      `https://www.screener.in/api/company/search/?q=${encodeURIComponent(query.trim())}`,
      { headers: HEADERS }
    );
    if (!res.ok) return [];
    const list = await res.json();
    if (!Array.isArray(list)) return [];
    return list
      .map((item) => {
        const urlMatch = String(item.url || '').match(/\/company\/([^/]+)\//);
        const short = urlMatch ? urlMatch[1].toUpperCase() : '';
        if (!short || /^\d+$/.test(short)) {
          // BSE numeric scrip code
          return short
            ? {
                symbol: `${short}.BO`,
                short,
                name: item.name,
                sector: 'Indian Equity',
                exchange: 'BSE',
                peers: [],
              }
            : null;
        }
        return {
          symbol: `${short}.NS`,
          short,
          name: item.name,
          sector: 'Indian Equity',
          exchange: 'NSE',
          peers: [],
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function fetchScreenerCompany(shortCode) {
  const cleanCode = String(shortCode || '').replace(/\.(NS|BO)$/i, '').toUpperCase();
  if (!cleanCode) return null;

  let html = '';
  for (const url of [
    `https://www.screener.in/company/${encodeURIComponent(cleanCode)}/consolidated/`,
    `https://www.screener.in/company/${encodeURIComponent(cleanCode)}/`,
  ]) {
    try {
      const resp = await fetch(url, { headers: HEADERS });
      if (!resp.ok) continue;
      const text = await resp.text();
      if (text.includes('profit-loss') && text.includes('Market Cap')) {
        // Check if consolidated page actually has P&L numbers, otherwise try standalone
        const plCheck = parseSectionTable(text, 'profit-loss');
        const salesRow = findRowValues(plCheck, ['sales', 'revenue']);
        const hasNumbers = salesRow.some((v) => parseNumber(v) !== null);
        html = text;
        if (hasNumbers) break;
      }
    } catch {
      // try next URL
    }
  }

  if (!html) return null;

  const topRatios = parseTopRatios(html);
  const meta = parseMetaInfo(html);
  const plTable = parseSectionTable(html, 'profit-loss');
  const bsTable = parseSectionTable(html, 'balance-sheet');
  const cfTable = parseSectionTable(html, 'cash-flow');
  const qTable = parseSectionTable(html, 'quarters');
  const shTable = parseSectionTable(html, 'shareholding');

  // Build annual financials map keyed by period label (e.g. "Mar 2025")
  const annualMap = new Map();

  if (plTable) {
    const sales = findRowValues(plTable, ['sales', 'revenue']);
    const opProfit = findRowValues(plTable, ['operating profit', 'financing profit']);
    const opm = findRowValues(plTable, ['opm %', 'financing margin %']);
    const netProfit = findRowValues(plTable, ['net profit']);
    const interest = findRowValues(plTable, ['interest']);

    plTable.headers.forEach((hdr, i) => {
      if (!hdr || hdr.toUpperCase() === 'TTM') return;
      const endDate = parsePeriodToEndDate(hdr);
      if (!endDate) return;
      const fy = `FY${endDate.slice(2, 4)}`;
      annualMap.set(hdr, {
        period: fy,
        rawPeriod: hdr,
        endDate,
        revenueCr: parseNumber(sales[i]),
        ebitCr: parseNumber(opProfit[i]),
        ebitdaCr: parseNumber(opProfit[i]),
        opmPct: parseNumber(opm[i]),
        patCr: parseNumber(netProfit[i]),
        interestExpenseCr: parseNumber(interest[i]),
      });
    });
  }

  if (bsTable) {
    const eqCap = findRowValues(bsTable, ['equity capital']);
    const reserves = findRowValues(bsTable, ['reserves']);
    const borrowings = findRowValues(bsTable, ['borrowings']);
    const otherLiab = findRowValues(bsTable, ['other liabilities']);
    const totalLiab = findRowValues(bsTable, ['total liabilities']);

    bsTable.headers.forEach((hdr, i) => {
      const endDate = parsePeriodToEndDate(hdr);
      if (!endDate) return;
      const fy = `FY${endDate.slice(2, 4)}`;
      const entry = annualMap.get(hdr) || { period: fy, rawPeriod: hdr, endDate };
      const eq = (parseNumber(eqCap[i]) || 0) + (parseNumber(reserves[i]) || 0);
      entry.equityCr = eq > 0 ? roundTo(eq, 2) : null;
      entry.totalDebtCr = parseNumber(borrowings[i]);
      entry.currentLiabilitiesCr = parseNumber(otherLiab[i]);
      entry.totalAssetsCr = parseNumber(totalLiab[i]);
      annualMap.set(hdr, entry);
    });
  }

  if (cfTable) {
    const cfo = findRowValues(cfTable, ['cash from operating activity']);
    const fcf = findRowValues(cfTable, ['free cash flow']);

    cfTable.headers.forEach((hdr, i) => {
      const endDate = parsePeriodToEndDate(hdr);
      if (!endDate) return;
      const fy = `FY${endDate.slice(2, 4)}`;
      const entry = annualMap.get(hdr) || { period: fy, rawPeriod: hdr, endDate };
      entry.cfoCr = parseNumber(cfo[i]);
      const fcfVal = parseNumber(fcf[i]);
      if (fcfVal !== null && entry.cfoCr !== null) {
        entry.capexCr = roundTo(fcfVal - entry.cfoCr, 2);
      }
      annualMap.set(hdr, entry);
    });
  }

  const annualFinancials = Array.from(annualMap.values())
    .sort((a, b) => b.endDate.localeCompare(a.endDate))
    .slice(0, 6);

  const quarterlyFinancials = [];
  if (qTable) {
    const qSales = findRowValues(qTable, ['sales', 'revenue']);
    const qOp = findRowValues(qTable, ['operating profit', 'financing profit']);
    const qPat = findRowValues(qTable, ['net profit']);
    qTable.headers.forEach((hdr, i) => {
      const endDate = parsePeriodToEndDate(hdr);
      if (!endDate) return;
      quarterlyFinancials.push({
        period: hdr,
        endDate,
        revenueCr: parseNumber(qSales[i]),
        ebitCr: parseNumber(qOp[i]),
        patCr: parseNumber(qPat[i]),
      });
    });
  }

  let shareholding = {};
  if (shTable && shTable.headers.length > 0) {
    const lastIdx = shTable.headers.length - 1;
    const prom = findRowValues(shTable, ['promoters']);
    const fii = findRowValues(shTable, ['fiis']);
    const dii = findRowValues(shTable, ['diis']);
    const pub = findRowValues(shTable, ['public']);
    shareholding = {
      quarter: shTable.headers[lastIdx],
      promoterPct: parseNumber(prom[lastIdx]),
      fiiPct: parseNumber(fii[lastIdx]),
      diiPct: parseNumber(dii[lastIdx]),
      publicPct: parseNumber(pub[lastIdx]),
    };
  }

  const pbRatio =
    topRatios.currentPrice && topRatios.bookValue && topRatios.bookValue > 0
      ? roundTo(topRatios.currentPrice / topRatios.bookValue, 2)
      : null;

  return {
    meta,
    topRatios: { ...topRatios, pbRatio },
    annualFinancials,
    quarterlyFinancials: quarterlyFinancials.slice(-6),
    shareholding,
  };
}
