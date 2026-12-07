import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GitCompare, Loader2, Sparkles, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import StockSearchBar from '../components/StockSearchBar';
import { formatCrores, formatINR, formatPct, formatRatio } from '../utils/formatters';

const PRESETS = [
  { label: 'IT: TCS vs INFY vs WIPRO', symbols: ['TCS.NS', 'INFY.NS', 'WIPRO.NS'] },
  { label: 'Banks: HDFC vs ICICI vs SBI', symbols: ['HDFCBANK.NS', 'ICICIBANK.NS', 'SBIN.NS'] },
  { label: 'Auto: Tata Motors vs M&M vs Maruti', symbols: ['TATAMOTORS.NS', 'M&M.NS', 'MARUTI.NS'] },
  { label: 'FMCG: HUL vs ITC vs Britannia', symbols: ['HINDUNILVR.NS', 'ITC.NS', 'BRITANNIA.NS'] },
];

export default function ComparePage() {
  const [searchParams] = useSearchParams();

  const initialSymbols = (searchParams.get('symbols') || 'TCS.NS,INFY.NS')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const initialReportIds = (searchParams.get('reportIds') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const [symbols, setSymbols] = useState(initialSymbols);
  const [selectedReportIds, setSelectedReportIds] = useState(initialReportIds);
  const [availableReports, setAvailableReports] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [aiVerdict, setAiVerdict] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/reports')
      .then((d) => setAvailableReports(d.reports || []))
      .catch(() => {});
  }, []);

  async function runComparison(syms = symbols, repIds = selectedReportIds) {
    if (syms.length + repIds.length < 2) {
      setError('Select at least 2 stocks or uploaded reports to compare.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/compare', {
        method: 'POST',
        body: JSON.stringify({
          symbols: syms,
          reportIds: repIds,
          includeVerdict: true,
        }),
      });
      setComparison(data.comparison || []);
      setAiVerdict(data.aiVerdict || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (symbols.length + selectedReportIds.length >= 2) {
      runComparison(symbols, selectedReportIds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addStock(stock) {
    if (!symbols.includes(stock.symbol) && symbols.length < 5) {
      setSymbols((prev) => [...prev, stock.symbol]);
    }
  }

  function removeStock(sym) {
    setSymbols((prev) => prev.filter((s) => s !== sym));
  }

  function toggleReport(id) {
    setSelectedReportIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  }

  const chartData = comparison.map((row) => ({
    name: row.symbol?.replace(/\.(NS|BO)$/i, '') || row.name,
    revenueCr: row.revenueCr || 0,
    patCr: row.patCr || 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">
          Compare Indian Stocks &amp; Reports
        </h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          Side-by-side comparison of NSE/BSE peers and your uploaded PDF reports with AI comparative verdict.
        </p>
      </div>

      {/* Selector Card */}
      <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setSymbols(p.symbols);
                runComparison(p.symbols, selectedReportIds);
              }}
              className="text-xs px-3 py-1.5 rounded-lg bg-black hover:bg-[#141414] text-neutral-300 border border-neutral-800 transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-8">
            <StockSearchBar
              onSelect={addStock}
              placeholder="Add an NSE/BSE stock to compare (e.g. HCLTECH, ICICIBANK, HAL)..."
            />
          </div>
          <div className="lg:col-span-4">
            <button
              type="button"
              onClick={() => runComparison()}
              disabled={loading || symbols.length + selectedReportIds.length < 2}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitCompare className="h-4 w-4" />}
              Run Comparison ({symbols.length + selectedReportIds.length})
            </button>
          </div>
        </div>

        {/* Selected Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {symbols.map((sym) => (
            <span
              key={sym}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono text-emerald-400"
            >
              {sym}
              <button
                type="button"
                onClick={() => removeStock(sym)}
                className="hover:text-rose-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}

          {availableReports.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 ml-2">
              <span className="text-xs text-neutral-500">Include PDF Report:</span>
              {availableReports.map((rep) => {
                const active = selectedReportIds.includes(rep._id);
                return (
                  <button
                    key={rep._id}
                    type="button"
                    onClick={() => toggleReport(rep._id)}
                    className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                      active
                        ? 'bg-neutral-800 border-neutral-500 text-white'
                        : 'bg-black border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {rep.companyName} ({rep.fiscalPeriod || 'PDF'})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading && (
        <div className="p-12 rounded-xl bg-[#0a0a0a] border border-neutral-800 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
          <p className="text-xs font-mono text-neutral-400">Fetching peer financials &amp; generating Groq AI verdict...</p>
        </div>
      )}

      {comparison.length > 0 && !loading && (
        <>
          {/* Comparison Table */}
          <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0d0d0d] border-b border-neutral-800 text-neutral-400">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold uppercase tracking-wider text-[11px]">Metric</th>
                    {comparison.map((c, idx) => (
                      <th key={idx} className="py-3.5 px-4 font-semibold text-neutral-100">
                        <div>{c.name}</div>
                        <div className="font-mono text-[11px] text-emerald-400 font-normal">
                          {c.symbol} • {c.source}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {[
                    { label: 'Share Price (₹)', render: (r) => formatINR(r.priceINR) },
                    { label: 'Market Cap', render: (r) => formatCrores(r.marketCapCr) },
                    { label: 'P/E Ratio', render: (r) => formatRatio(r.peRatio) },
                    { label: 'P/B Ratio', render: (r) => formatRatio(r.pbRatio) },
                    { label: 'Revenue (Latest)', render: (r) => formatCrores(r.revenueCr) },
                    { label: 'Net Profit (PAT)', render: (r) => formatCrores(r.patCr) },
                    { label: 'Revenue Growth YoY', render: (r) => formatPct(r.revenueGrowthYoY) },
                    { label: 'PAT Growth YoY', render: (r) => formatPct(r.patGrowthYoY) },
                    { label: 'Operating Margin %', render: (r) => formatPct(r.operatingMarginPct) },
                    { label: 'Net Profit Margin %', render: (r) => formatPct(r.netProfitMarginPct) },
                    { label: 'ROE %', render: (r) => formatPct(r.roePct) },
                    { label: 'ROCE %', render: (r) => formatPct(r.rocePct) },
                    { label: 'Debt / Equity', render: (r) => formatRatio(r.debtToEquity) },
                    { label: 'Operating Cash Flow', render: (r) => formatCrores(r.cfoCr) },
                    { label: 'Free Cash Flow', render: (r) => formatCrores(r.fcfCr) },
                  ].map((rowDef) => (
                    <tr key={rowDef.label} className="hover:bg-[#111111]">
                      <td className="py-3 px-4 font-medium text-neutral-400">{rowDef.label}</td>
                      {comparison.map((c, idx) => (
                        <td key={idx} className="py-3 px-4 font-mono tabular-nums text-neutral-100">
                          {rowDef.render(c)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Comparative Revenue & PAT Chart */}
          <div className="p-5 rounded-xl bg-[#0a0a0a] border border-neutral-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-4">
              Scale Comparison: Revenue vs PAT (₹ Crores)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" vertical={false} />
                  <XAxis dataKey="name" stroke="#737373" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#737373" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    contentStyle={{
                      backgroundColor: '#0a0a0a',
                      borderColor: '#262626',
                      borderRadius: '0.65rem',
                      color: '#f5f5f5',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')} Cr`, undefined]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', color: '#a3a3a3' }} />
                  <Bar dataKey="revenueCr" name="Revenue (₹ Cr)" fill="#d4d4d4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="patCr" name="PAT (₹ Cr)" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Verdict */}
          {aiVerdict && (
            <div className="rounded-xl bg-[#0a0a0a] border border-emerald-500/25 p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-3">
                <Sparkles className="h-4 w-4" />
                ArthaAI Comparative Verdict
              </div>
              <div className="ai-prose text-sm text-neutral-300">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiVerdict}</ReactMarkdown>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
