import { ALIAS_MAP, INDIAN_STOCKS } from '../../data/indianStocks.js';
import { StockCache } from '../../models/StockCache.js';
import { getDbStatus } from '../../config/db.js';
import { computeFinancialRatios, roundTo } from './ratioEngine.service.js';
import { fetchScreenerCompany, searchScreenerStocks } from './screener.service.js';

function decodeXml(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

async function fetchStockNews(symbol, companyName = '') {
  const short = symbol.replace(/\.(NS|BO)$/i, '');
  const urls = [
    `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(symbol)}&region=IN&lang=en-IN`,
    `https://news.google.com/rss/search?q=${encodeURIComponent(`${companyName || short} NSE stock`)}&hl=en-IN&gl=IN&ceid=IN:en`,
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5).map((m) => {
        const block = m[1];
        const title = decodeXml(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
        const link = decodeXml(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '');
        const pubDate = decodeXml(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '');
        const source = decodeXml(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || '');
        return {
          title,
          publisher: source || (url.includes('yahoo') ? 'Yahoo Finance' : 'Google News India'),
          link,
          publishedAt: pubDate ? new Date(pubDate).toISOString() : null,
        };
      });
      if (items.length > 0) return items;
    } catch {
      // try next RSS feed
    }
  }
  return [];
}

function rawNum(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'object' && 'raw' in val) return rawNum(val.raw);
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

async function fetchYahooChartQuote(symbol) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      symbol
    )}?range=5d&interval=1d`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta) return null;

    const current = rawNum(meta.regularMarketPrice);
    const prevClose = rawNum(meta.chartPreviousClose) ?? rawNum(meta.previousClose);
    const change = current !== null && prevClose !== null ? roundTo(current - prevClose, 2) : null;
    const changePct =
      current !== null && prevClose ? roundTo(((current - prevClose) / prevClose) * 100, 2) : null;

    return {
      symbol: meta.symbol || symbol,
      name: meta.longName || meta.shortName || null,
      currency: meta.currency || 'INR',
      current: roundTo(current, 2),
      previousClose: roundTo(prevClose, 2),
      change,
      changePct,
      fiftyTwoWeekHigh: roundTo(rawNum(meta.fiftyTwoWeekHigh), 2),
      fiftyTwoWeekLow: roundTo(rawNum(meta.fiftyTwoWeekLow), 2),
      dayHigh: roundTo(rawNum(meta.regularMarketDayHigh), 2),
      dayLow: roundTo(rawNum(meta.regularMarketDayLow), 2),
    };
  } catch {
    return null;
  }
}

export async function normalizeIndianSymbol(input) {
  const cleaned = String(input || '').trim().toUpperCase();
  if (!cleaned) return null;

  if (cleaned.endsWith('.NS') || cleaned.endsWith('.BO')) {
    return cleaned;
  }

  if (ALIAS_MAP[cleaned]) {
    return ALIAS_MAP[cleaned];
  }

  const localExact = INDIAN_STOCKS.find(
    (s) =>
      s.short === cleaned ||
      s.symbol === cleaned ||
      s.name.toUpperCase() === cleaned ||
      s.name.toUpperCase().includes(cleaned)
  );
  if (localExact) {
    return localExact.symbol;
  }

  // Try Screener search next (fast & Indian-market native)
  const screenerMatches = await searchScreenerStocks(input);
  if (screenerMatches.length > 0) {
    return screenerMatches[0].symbol;
  }

  if (/^[A-Z0-9&-]{2,20}$/.test(cleaned)) {
    return `${cleaned}.NS`;
  }

  return null;
}

export async function searchIndianStocks(query = '') {
  const q = String(query || '').trim().toLowerCase();

  if (!q) {
    return INDIAN_STOCKS.slice(0, 20).map((s) => ({
      symbol: s.symbol,
      short: s.short,
      name: s.name,
      sector: s.sector,
      exchange: 'NSE',
      peers: s.peers,
    }));
  }

  const localMatches = INDIAN_STOCKS.filter(
    (s) =>
      s.short.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.sector.toLowerCase().includes(q) ||
      s.symbol.toLowerCase().includes(q)
  ).slice(0, 12);

  const formattedLocal = localMatches.map((s) => ({
    symbol: s.symbol,
    short: s.short,
    name: s.name,
    sector: s.sector,
    exchange: 'NSE',
    peers: s.peers,
  }));

  const screenerMatches = await searchScreenerStocks(query);
  const seen = new Set(formattedLocal.map((x) => x.symbol));
  for (const r of screenerMatches) {
    if (!seen.has(r.symbol)) {
      seen.add(r.symbol);
      formattedLocal.push(r);
    }
  }

  return formattedLocal.slice(0, 15);
}

export async function fetchIndianStockSnapshot(symbolOrName, { forceRefresh = false } = {}) {
  const symbol = await normalizeIndianSymbol(symbolOrName);
  if (!symbol) {
    const err = new Error(`Could not resolve Indian stock symbol for "${symbolOrName}".`);
    err.statusCode = 404;
    throw err;
  }

  // Check MongoDB cache first (if connected)
  if (!forceRefresh && getDbStatus() === 'connected') {
    const cached = await StockCache.findOne({ ticker: symbol }).lean();
    if (cached && cached.snapshot) {
      const ageMs = Date.now() - new Date(cached.updatedAt).getTime();
      if (ageMs < 15 * 60 * 1000) {
        return { ...cached.snapshot, fromCache: true };
      }
    }
  }

  const shortSymbol = symbol.replace(/\.(NS|BO)$/i, '');

  const [chartRes, screenerRes, newsRes] = await Promise.allSettled([
    fetchYahooChartQuote(symbol),
    fetchScreenerCompany(shortSymbol),
    fetchStockNews(symbol, shortSymbol),
  ]);

  const chartQuote = chartRes.status === 'fulfilled' ? chartRes.value : null;
  const screener = screenerRes.status === 'fulfilled' ? screenerRes.value : null;
  const newsItems = newsRes.status === 'fulfilled' ? newsRes.value || [] : [];

  if (!chartQuote && !screener) {
    const notFoundErr = new Error(
      `No NSE/BSE market data found for "${symbol}". Check the ticker symbol (e.g., RELIANCE.NS, TCS.NS, HDFCBANK.NS).`
    );
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  const localInfo = INDIAN_STOCKS.find((s) => s.symbol === symbol);
  const top = screener?.topRatios || {};
  const annualFinancials = screener?.annualFinancials || [];
  const quarterlyFinancials = screener?.quarterlyFinancials || [];
  const latestAnnual = annualFinancials[0] || {};

  const curPrice = chartQuote?.current ?? top.currentPrice ?? null;
  const prevClose = chartQuote?.previousClose ?? null;
  const fiftyTwoWeekHigh = chartQuote?.fiftyTwoWeekHigh ?? top.high52W ?? null;
  const fiftyTwoWeekLow = chartQuote?.fiftyTwoWeekLow ?? top.low52W ?? null;

  const snapshot = {
    symbol,
    shortSymbol,
    exchange: symbol.endsWith('.BO') ? 'BSE' : 'NSE',
    name:
      chartQuote?.name ||
      screener?.meta?.companyName ||
      localInfo?.name ||
      symbol,
    sector: screener?.meta?.sector || localInfo?.sector || 'Indian Equities',
    industry: screener?.meta?.industry || '',
    businessSummary: screener?.meta?.about || '',
    currency: chartQuote?.currency || 'INR',
    asOf: new Date().toISOString(),
    dataSources: [
      ...(chartQuote ? ['NSE/BSE Live Quote'] : []),
      ...(screener ? ['Screener Indian Fundamentals'] : []),
    ],
    price: {
      current: roundTo(curPrice, 2),
      previousClose: roundTo(prevClose, 2),
      change: chartQuote?.change ?? null,
      changePct: chartQuote?.changePct ?? null,
      fiftyTwoWeekHigh: roundTo(fiftyTwoWeekHigh, 2),
      fiftyTwoWeekLow: roundTo(fiftyTwoWeekLow, 2),
      dayHigh: chartQuote?.dayHigh ?? null,
      dayLow: chartQuote?.dayLow ?? null,
    },
    metrics: {
      marketCapCr: top.marketCapCr ?? null,
      peRatio: top.peRatio ?? null,
      pbRatio: top.pbRatio ?? null,
      bookValuePerShare: top.bookValue ?? null,
      dividendYieldPct: top.dividendYieldPct ?? null,
      faceValue: top.faceValue ?? null,
      rocePct: top.rocePct ?? null,
      roePct: top.roePct ?? null,
      revenueCr: latestAnnual.revenueCr ?? null,
      ebitdaCr: latestAnnual.ebitdaCr ?? null,
      totalDebtCr: latestAnnual.totalDebtCr ?? null,
      cfoCr: latestAnnual.cfoCr ?? null,
      operatingMarginPct: latestAnnual.opmPct ?? null,
      promoterPct: screener?.shareholding?.promoterPct ?? null,
      fiiPct: screener?.shareholding?.fiiPct ?? null,
      diiPct: screener?.shareholding?.diiPct ?? null,
      publicPct: screener?.shareholding?.publicPct ?? null,
    },
    shareholding: screener?.shareholding || {},
    annualFinancials,
    quarterlyFinancials,
    suggestedPeers: localInfo?.peers || [],
    recentNews: newsItems.slice(0, 5),
  };

  snapshot.computedRatios = computeFinancialRatios(snapshot);
  // Preserve Screener's authoritative ROCE & ROE if computedRatios couldn't derive ROCE from balance sheet
  if (top.rocePct !== null && top.rocePct !== undefined) {
    snapshot.computedRatios.rocePct = top.rocePct;
  }
  if (top.roePct !== null && top.roePct !== undefined) {
    snapshot.computedRatios.roePct = top.roePct;
  }

  if (getDbStatus() === 'connected') {
    await StockCache.findOneAndUpdate(
      { ticker: symbol },
      { ticker: symbol, snapshot, updatedAt: new Date() },
      { upsert: true }
    ).catch(() => {});
  }

  return snapshot;
}
