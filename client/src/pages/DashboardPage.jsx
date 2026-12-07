import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, GitCompare, Star, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';
import AnalystChatPanel from '../components/AnalystChatPanel';
import StockSearchBar from '../components/StockSearchBar';

const POPULAR_COMPARISONS = [
  { label: 'TCS vs Infosys vs Wipro', symbols: ['TCS.NS', 'INFY.NS', 'WIPRO.NS'] },
  { label: 'HDFC Bank vs ICICI Bank vs SBI', symbols: ['HDFCBANK.NS', 'ICICIBANK.NS', 'SBIN.NS'] },
  { label: 'Tata Motors vs M&M vs Maruti', symbols: ['TATAMOTORS.NS', 'M&M.NS', 'MARUTI.NS'] },
  { label: 'Zomato (Eternal) vs Swiggy vs Nykaa', symbols: ['ETERNAL.NS', 'SWIGGY.NS', 'NYKAA.NS'] },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);

  useEffect(() => {
    apiFetch('/api/reports')
      .then((d) => setReports(d.reports || []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Command Banner */}
      <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 mb-1">
              NSE / BSE Research Terminal
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Welcome back, {user?.name?.split(' ')[0]}
            </h1>
            <p className="text-sm text-neutral-400 mt-1 max-w-2xl">
              Upload any company financial report PDF for page-cited RAG analysis, or select an NSE/BSE stock directly without a report.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/reports"
              className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs flex items-center gap-2 transition-colors"
            >
              <FileText className="h-4 w-4" />
              Upload PDF Report
            </Link>
            <Link
              to="/stocks"
              className="px-4 py-2.5 rounded-lg bg-[#111111] hover:bg-[#1a1a1a] text-neutral-100 font-medium text-xs flex items-center gap-2 border border-neutral-800 transition-colors"
            >
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              Pick Stock (No Report)
            </Link>
          </div>
        </div>

        <div className="mt-5 max-w-xl">
          <StockSearchBar
            placeholder="Quick jump: search any NSE/BSE stock (e.g. RELIANCE, TCS, HAL, Zomato)..."
            onSelect={(stock) => navigate(`/stocks?symbol=${encodeURIComponent(stock.symbol)}`)}
          />
        </div>
      </div>

      {/* Watchlist & Recent Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-400" />
              Watchlist
            </h2>
            <Link to="/stocks" className="text-xs text-emerald-400 hover:underline">
              Explore all
            </Link>
          </div>
          <div className="space-y-2">
            {(user?.watchlist || []).map((item) => (
              <Link
                key={item.symbol}
                to={`/stocks?symbol=${encodeURIComponent(item.symbol)}`}
                className="flex items-center justify-between p-3 rounded-lg bg-black hover:bg-[#111111] border border-neutral-800/90 hover:border-neutral-700 transition-colors"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-emerald-400">
                    {item.symbol}
                  </span>
                  <p className="text-sm text-neutral-200">{item.name}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-neutral-600" />
              </Link>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-neutral-800">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-2.5 flex items-center gap-1.5">
              <GitCompare className="h-3.5 w-3.5 text-neutral-400" />
              Instant Peer Comparisons
            </h3>
            <div className="flex flex-wrap gap-2">
              {POPULAR_COMPARISONS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    navigate(`/compare?symbols=${encodeURIComponent(preset.symbols.join(','))}`)
                  }
                  className="text-xs px-3 py-1.5 rounded-lg bg-black hover:bg-[#121212] text-neutral-300 border border-neutral-800 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Reports */}
        <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
              <FileText className="h-4 w-4 text-neutral-400" />
              Recent Financial Reports (RAG)
            </h2>
            <Link to="/reports" className="text-xs text-emerald-400 hover:underline">
              Manage reports
            </Link>
          </div>
          {reports.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center border border-dashed border-neutral-800 rounded-lg p-4 bg-black">
              <p className="text-sm text-neutral-300">No PDF reports uploaded yet</p>
              <p className="text-xs text-neutral-500 mt-1">
                Upload an Annual Report or Quarterly Result PDF, or use Stock Explorer without a report.
              </p>
              <Link
                to="/reports"
                className="mt-3 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
              >
                Upload First PDF
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {reports.slice(0, 5).map((rep) => (
                <Link
                  key={rep._id}
                  to={`/reports?id=${rep._id}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-black hover:bg-[#111111] border border-neutral-800/90 hover:border-neutral-700 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-100 truncate">
                      {rep.companyName}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {rep.fiscalPeriod || rep.reportType} • {rep.pageCount} pages
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                    {rep.executiveSummary?.healthVerdict || rep.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* General AI Financial Agent */}
      <AnalystChatPanel
        mode="general"
        title="Ask ArthaAI Anything (No Report Required)"
        subtitle="Groq Cloud Agent automatically fetches NSE/BSE fundamentals & compares peers"
        quickPrompts={[
          'Explain Reliance Industries financial health and debt position simply',
          'Compare TCS vs Infosys on margins, ROE, and valuation',
          'Is HDFC Bank growing profitably? Break down key numbers in ₹ Cr',
          'Explain Eternal (Zomato) cash flows and profitability trend',
        ]}
      />
    </div>
  );
}
