import { Report } from '../../models/Report.js';
import { retrieveReportChunks } from '../rag/retriever.service.js';
import { fetchIndianStockSnapshot } from '../market/indianMarket.service.js';

export const AGENT_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_report_chunks',
      description:
        'Search the uploaded PDF financial report(s) for specific financial statements, management commentary, risks, auditor notes, or segment details. Returns text excerpts with exact page numbers.',
      parameters: {
        type: 'object',
        properties: {
          reportId: {
            type: 'string',
            description: 'The MongoDB ID of the uploaded report to search.',
          },
          query: {
            type: 'string',
            description: 'Focused financial search query (e.g. "revenue from operations EBITDA debt cash flow").',
          },
          topK: {
            type: 'number',
            description: 'Number of chunks to retrieve (default 6, max 10).',
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_indian_stock_financials',
      description:
        'Fetch live NSE/BSE stock price, valuation multiples (P/E, P/B, Market Cap in ₹ Cr), annual & quarterly financials, cash flows, computed ratios (ROE, ROCE, OPM, Debt/Equity, CAGR), and recent news for any Indian stock — no uploaded PDF required.',
      parameters: {
        type: 'object',
        properties: {
          symbol: {
            type: 'string',
            description:
              'Indian company name or NSE/BSE ticker (e.g. "RELIANCE.NS", "TCS", "HDFC Bank", "Zomato").',
          },
        },
        required: ['symbol'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'compare_indian_companies',
      description:
        'Compare 2 to 5 Indian companies side-by-side using live NSE/BSE fundamentals and/or uploaded financial reports.',
      parameters: {
        type: 'object',
        properties: {
          symbols: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of Indian stock names or NSE/BSE tickers (e.g. ["TCS.NS", "INFY.NS", "WIPRO.NS"]).',
          },
          reportIds: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional list of uploaded report IDs to include in comparison.',
          },
        },
        required: ['symbols'],
      },
    },
  },
];

export async function buildComparisonPayload({ symbols = [], reportIds = [], userId }) {
  const cleanSymbols = [...new Set((symbols || []).map((s) => String(s).trim()).filter(Boolean))].slice(0, 5);
  const cleanReports = [...new Set((reportIds || []).map((id) => String(id).trim()).filter(Boolean))].slice(0, 3);

  const [stockResults, reportResults] = await Promise.all([
    Promise.allSettled(cleanSymbols.map((sym) => fetchIndianStockSnapshot(sym))),
    cleanReports.length > 0 && userId
      ? Report.find({ _id: { $in: cleanReports }, userId }).lean()
      : Promise.resolve([]),
  ]);

  const stocks = [];
  const errors = [];

  stockResults.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      stocks.push(res.value);
    } else {
      errors.push({ symbol: cleanSymbols[idx], error: res.reason?.message || 'Failed to fetch' });
    }
  });

  const rows = [
    ...stocks.map((s) => ({
      source: 'NSE/BSE Live',
      name: s.name,
      symbol: s.symbol,
      sector: s.sector,
      priceINR: s.price?.current ?? null,
      changePct: s.price?.changePct ?? null,
      marketCapCr: s.metrics?.marketCapCr ?? null,
      peRatio: s.metrics?.peRatio ?? null,
      pbRatio: s.metrics?.pbRatio ?? null,
      revenueCr: s.computedRatios?.revenueCr ?? s.metrics?.revenueCr ?? null,
      patCr: s.computedRatios?.patCr ?? null,
      revenueGrowthYoY: s.computedRatios?.revenueGrowthYoY ?? null,
      patGrowthYoY: s.computedRatios?.patGrowthYoY ?? null,
      operatingMarginPct: s.computedRatios?.operatingMarginPct ?? null,
      netProfitMarginPct: s.computedRatios?.netProfitMarginPct ?? null,
      roePct: s.computedRatios?.roePct ?? null,
      rocePct: s.computedRatios?.rocePct ?? null,
      debtToEquity: s.computedRatios?.debtToEquity ?? null,
      cfoCr: s.computedRatios?.cfoCr ?? null,
      fcfCr: s.computedRatios?.fcfCr ?? null,
      dividendYieldPct: s.metrics?.dividendYieldPct ?? null,
      annualFinancials: s.annualFinancials || [],
    })),
    ...reportResults.map((r) => ({
      source: `Uploaded Report (${r.fiscalPeriod || 'PDF'})`,
      reportId: r._id,
      name: r.companyName,
      symbol: r.ticker || 'REPORT',
      sector: r.reportType,
      priceINR: null,
      changePct: null,
      marketCapCr: null,
      peRatio: null,
      pbRatio: null,
      revenueCr: r.extractedMetrics?.revenueCr ?? null,
      patCr: r.extractedMetrics?.patCr ?? null,
      revenueGrowthYoY: r.extractedMetrics?.revenueGrowthYoYPct ?? null,
      patGrowthYoY: r.extractedMetrics?.patGrowthYoYPct ?? null,
      operatingMarginPct: r.extractedMetrics?.opmPct ?? null,
      netProfitMarginPct: r.extractedMetrics?.npmPct ?? null,
      roePct: r.extractedMetrics?.roePct ?? null,
      rocePct: null,
      debtToEquity: r.extractedMetrics?.debtToEquity ?? null,
      cfoCr: r.extractedMetrics?.cfoCr ?? null,
      fcfCr: null,
      dividendYieldPct: null,
      annualFinancials: [],
    })),
  ];

  return { rows, errors };
}

export async function executeAgentTool({ name, args = {}, userId, defaultReportIds = [] }) {
  const citations = [];

  if (name === 'search_report_chunks') {
    const targetReportId = args.reportId || defaultReportIds[0];
    if (!targetReportId) {
      return {
        result: { error: 'No uploaded reportId available. Ask the user to select or upload a report, or use get_indian_stock_financials instead.' },
        citations,
      };
    }

    const report = await Report.findOne({ _id: targetReportId, userId }).lean();
    if (!report) {
      return { result: { error: 'Report not found or unauthorized.' }, citations };
    }

    const topK = Math.min(Math.max(Number(args.topK) || 6, 1), 10);
    const chunks = await retrieveReportChunks({
      reportId: report._id,
      userId,
      query: args.query || 'financial highlights revenue profit debt',
      topK,
    });

    for (const c of chunks) {
      citations.push({
        type: 'report',
        reportId: String(report._id),
        companyName: report.companyName,
        pageNumber: c.pageNumber,
        section: c.sectionGuess,
        snippet: c.content.slice(0, 180),
      });
    }

    return {
      result: {
        companyName: report.companyName,
        fiscalPeriod: report.fiscalPeriod,
        extractedMetrics: report.extractedMetrics,
        excerpts: chunks.map((c) => ({
          pageNumber: c.pageNumber,
          section: c.sectionGuess,
          score: c.score,
          text: c.content,
        })),
      },
      citations,
    };
  }

  if (name === 'get_indian_stock_financials') {
    const snapshot = await fetchIndianStockSnapshot(args.symbol);
    citations.push({
      type: 'market',
      symbol: snapshot.symbol,
      name: snapshot.name,
      asOf: snapshot.asOf,
    });
    return {
      result: {
        symbol: snapshot.symbol,
        name: snapshot.name,
        exchange: snapshot.exchange,
        sector: snapshot.sector,
        industry: snapshot.industry,
        businessSummary: snapshot.businessSummary?.slice(0, 700),
        asOf: snapshot.asOf,
        price: snapshot.price,
        metrics: snapshot.metrics,
        computedRatios: snapshot.computedRatios,
        annualFinancials: snapshot.annualFinancials.slice(0, 4),
        quarterlyFinancials: snapshot.quarterlyFinancials.slice(-4),
        suggestedPeers: snapshot.suggestedPeers,
        recentNews: snapshot.recentNews.slice(0, 3),
      },
      citations,
    };
  }

  if (name === 'compare_indian_companies') {
    const payload = await buildComparisonPayload({
      symbols: args.symbols || [],
      reportIds: args.reportIds || defaultReportIds,
      userId,
    });

    for (const row of payload.rows) {
      citations.push({
        type: row.reportId ? 'report' : 'market',
        symbol: row.symbol,
        name: row.name,
      });
    }

    return { result: payload, citations };
  }

  return { result: { error: `Unknown tool: ${name}` }, citations };
}
