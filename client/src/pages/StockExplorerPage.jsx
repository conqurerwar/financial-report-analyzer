import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  GitCompare,
  Loader2,
  Newspaper,
  RefreshCw,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StockSearchBar from '../components/StockSearchBar';
import { RevenuePatChart } from '../components/FinancialCharts';
import AnalystChatPanel from '../components/AnalystChatPanel';
import { formatCrores, formatINR, formatPct, formatRatio } from '../utils/formatters';

const QUICK_PICKS = [
  'RELIANCE.NS',
  'TCS.NS',
  'HDFCBANK.NS',
  'TATAMOTORS.NS',
  'ETERNAL.NS',
  'HAL.NS',
  'ITC.NS',
];

export default function StockExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, addToWatchlist, removeFromWatchlist } = useAuth();

  const initialSymbol = searchParams.get('symbol') || 'TCS.NS';
  const [symbol, setSymbol] = useState(initialSymbol);
  const [stock, setStock] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadStock(targetSym, forceRefresh = false) {
    if (!targetSym) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(
        `/api/stocks/${encodeURIComponent(targetSym)}${forceRefresh ? '?refresh=true' : ''}`
      );
      setStock(data.stock);
      setSymbol(data.stock.symbol);
      setSearchParams({ symbol: data.stock.symbol });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStock(initialSymbol);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isWatched = user?.watchlist?.some((w) => w.symbol === stock?.symbol);

  function handleToggleWatchlist() {
    if (!stock) return;
    if (isWatched) removeFromWatchlist(stock.symbol);
    else addToWatchlist(stock.symbol, stock.name);
  }

  const ratios = stock?.computedRatios || {};
  const metrics = stock?.metrics || {};
  const isUp = (stock?.price?.changePct ?? 0) >= 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">
          Stock Explorer (No Report Needed)
        </h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          Pick any NSE or BSE company — live quotes &amp; fundamentals normalized in ₹ Crores.
        </p>
      </div>

      {/* Search + Quick Picks */}
      <div className="space-y-3">
        <StockSearchBar
          onSelect={(picked) => loadStock(picked.symbol)}
          placeholder="Search NSE/BSE stock by name or ticker (e.g. Infosys, TITAN, SBI, IRCTC)..."
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-wider text-neutral-600">Popular:</span>
          {QUICK_PICKS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => loadStock(sym)}
              className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors ${
                symbol === sym
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
                  : 'bg-[#0a0a0a] border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
              }`}
            >
              {sym.replace('.NS', '')}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="p-12 rounded-xl bg-[#0a0a0a] border border-neutral-800 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
          <p className="text-xs font-mono text-neutral-400">Loading NSE/BSE fundamentals for {symbol}...</p>
        </div>
      )}

      {error && !loading && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-sm text-rose-300">
          {error}
        </div>
      )}

      {stock && !loading && (
        <>
          {/* Stock Header Card */}
          <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                    {stock.symbol}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800">
                    {stock.sector}
                  </span>
                  {stock.industry && (
                    <span className="text-xs text-neutral-500">{stock.industry}</span>
                  )}
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-white mt-2">{stock.name}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-left lg:text-right">
                  <div className="text-2xl font-bold font-mono tabular-nums text-white">
                    {formatINR(stock.price?.current)}
                  </div>
                  <div
                    className={`text-xs font-mono font-medium flex items-center lg:justify-end gap-1 mt-0.5 ${
                      isUp ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isUp ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {formatPct(stock.price?.changePct)} (52W: {formatINR(stock.price?.fiftyTwoWeekLow, 0)} – {formatINR(stock.price?.fiftyTwoWeekHigh, 0)})
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleWatchlist}
                    className={`p-2.5 rounded-lg border transition-colors ${
                      isWatched
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                        : 'bg-black border-neutral-800 text-neutral-400 hover:text-amber-400'
                    }`}
                    title={isWatched ? 'Remove from Watchlist' : 'Add to Watchlist'}
                  >
                    <Star className={`h-4 w-4 ${isWatched ? 'fill-amber-400' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => loadStock(stock.symbol, true)}
                    className="p-2.5 rounded-lg bg-black border border-neutral-800 text-neutral-400 hover:text-emerald-400 transition-colors"
                    title="Refresh live quote"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const peerList = [stock.symbol, ...(stock.suggestedPeers || []).slice(0, 2)];
                      navigate(`/compare?symbols=${encodeURIComponent(peerList.join(','))}`);
                    }}
                    className="px-3.5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <GitCompare className="h-4 w-4" />
                    Compare Peers
                  </button>
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 mt-6">
              {[
                { label: 'Market Cap', value: formatCrores(metrics.marketCapCr) },
                { label: 'P/E Ratio', value: formatRatio(metrics.peRatio) },
                { label: 'P/B Ratio', value: formatRatio(metrics.pbRatio) },
                { label: 'ROE', value: formatPct(ratios.roePct) },
                { label: 'ROCE', value: formatPct(ratios.rocePct) },
                { label: 'OPM %', value: formatPct(ratios.operatingMarginPct) },
                { label: 'NPM %', value: formatPct(ratios.netProfitMarginPct) },
                { label: 'Debt / Equity', value: formatRatio(ratios.debtToEquity) },
                { label: 'Latest Revenue', value: formatCrores(ratios.revenueCr) },
                { label: 'Latest PAT', value: formatCrores(ratios.patCr) },
                { label: 'Free Cash Flow', value: formatCrores(ratios.fcfCr) },
                { label: 'CFO / PAT', value: formatRatio(ratios.cfoToPatRatio) },
                {
                  label: 'Promoters',
                  value:
                    metrics.promoterPct !== null && metrics.promoterPct !== undefined
                      ? `${metrics.promoterPct}%`
                      : '—',
                },
                {
                  label: 'FII / DII',
                  value:
                    metrics.fiiPct !== null || metrics.diiPct !== null
                      ? `${metrics.fiiPct ?? 0}% / ${metrics.diiPct ?? 0}%`
                      : '—',
                },
              ].map((m) => (
                <div
                  key={m.label}
                  className="p-3 rounded-lg bg-black border border-neutral-800/90"
                >
                  <div className="text-[11px] text-neutral-500">{m.label}</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-neutral-100 mt-0.5">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RevenuePatChart
              data={stock.annualFinancials}
              title="Annual Revenue vs Net Profit (₹ Crores)"
            />
            <RevenuePatChart
              data={stock.quarterlyFinancials}
              title="Quarterly Revenue vs Net Profit (₹ Crores)"
            />
          </div>

          {/* AI Analyst Chat pre-loaded for this stock */}
          <AnalystChatPanel
            key={stock.symbol}
            mode="stock"
            tickers={[stock.symbol]}
            title={`Ask ArthaAI about ${stock.shortSymbol}`}
            subtitle={`Analyzing ${stock.name} without needing an uploaded PDF`}
            quickPrompts={[
              `Explain ${stock.shortSymbol}'s business and financial health simply`,
              `What are the biggest green flags and red flags for ${stock.shortSymbol}?`,
              `Is ${stock.shortSymbol} expensive right now compared to its sector peers?`,
              `Break down ${stock.shortSymbol}'s cash flow quality and debt safety`,
            ]}
          />

          {/* Business Summary & News */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {stock.businessSummary && (
              <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                  Business Overview
                </h3>
                <p className="text-xs text-neutral-400 leading-relaxed">{stock.businessSummary}</p>
              </div>
            )}

            {stock.recentNews?.length > 0 && (
              <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3 flex items-center gap-2">
                  <Newspaper className="h-4 w-4 text-neutral-400" />
                  Recent Headlines
                </h3>
                <div className="space-y-2">
                  {stock.recentNews.map((n, idx) => (
                    <a
                      key={idx}
                      href={n.link}
                      target="_blank"
                      rel="noreferrer"
                      className="block p-3 rounded-lg bg-black hover:bg-[#111111] border border-neutral-800/90 hover:border-neutral-700 transition-colors"
                    >
                      <p className="text-xs font-medium text-neutral-200 line-clamp-2">{n.title}</p>
                      <p className="text-[11px] text-neutral-500 mt-1">{n.publisher}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
