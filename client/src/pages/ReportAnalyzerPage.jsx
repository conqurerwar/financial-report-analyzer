import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  GitCompare,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import AnalystChatPanel from '../components/AnalystChatPanel';
import { formatCrores, formatPct, formatRatio } from '../utils/formatters';

export default function ReportAnalyzerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [file, setFile] = useState(null);
  const [companyName, setCompanyName] = useState('');
  const [ticker, setTicker] = useState('');
  const [reportType, setReportType] = useState('annual');
  const [fiscalPeriod, setFiscalPeriod] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function loadReports(selectId = null) {
    try {
      const data = await apiFetch('/api/reports');
      const list = data.reports || [];
      setReports(list);
      const targetId = selectId || searchParams.get('id');
      if (targetId) {
        const match = list.find((r) => r._id === targetId);
        if (match) setSelectedReport(match);
      } else if (list.length > 0 && !selectedReport) {
        setSelectedReport(list[0]);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF financial report first.');
      return;
    }

    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (companyName.trim()) formData.append('companyName', companyName.trim());
      if (ticker.trim()) formData.append('ticker', ticker.trim());
      formData.append('reportType', reportType);
      if (fiscalPeriod.trim()) formData.append('fiscalPeriod', fiscalPeriod.trim());

      const data = await apiFetch('/api/reports/upload', {
        method: 'POST',
        body: formData,
      });

      setFile(null);
      setCompanyName('');
      setTicker('');
      setFiscalPeriod('');
      setSelectedReport(data.report);
      setSearchParams({ id: data.report._id });
      await loadReports(data.report._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    try {
      await apiFetch(`/api/reports/${id}`, { method: 'DELETE' });
      const remaining = reports.filter((r) => r._id !== id);
      setReports(remaining);
      if (selectedReport?._id === id) {
        setSelectedReport(remaining[0] || null);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const summary = selectedReport?.executiveSummary;
  const metrics = selectedReport?.extractedMetrics || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">
          Financial Report Analyzer (PDF + Hybrid RAG)
        </h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          Upload any Indian company Annual Report, Quarterly Result, or Investor Presentation PDF for automated executive analysis &amp; page-cited Q&amp;A.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Upload & Report List */}
        <div className="lg:col-span-4 space-y-5">
          <form
            onSubmit={handleUpload}
            className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5 space-y-3.5"
          >
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-2">
              <Upload className="h-4 w-4 text-emerald-400" />
              Upload PDF Report
            </h2>

            <label className="block border border-dashed border-neutral-700 hover:border-emerald-500/60 rounded-lg p-4 text-center cursor-pointer bg-black transition-colors">
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <FileText className="h-6 w-6 text-neutral-500 mx-auto mb-1.5" />
              <p className="text-xs font-medium text-neutral-200 truncate">
                {file ? file.name : 'Click to choose PDF (up to 30 MB)'}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                Annual Report, Q-Results, DRHP, Investor Deck
              </p>
            </label>

            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Company Name (optional — auto-detected)"
              className="w-full px-3 py-2 rounded-lg bg-black border border-neutral-800 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-emerald-500/60"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                placeholder="NSE Ticker (e.g. TCS)"
                className="w-full px-3 py-2 rounded-lg bg-black border border-neutral-800 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-emerald-500/60"
              />
              <input
                type="text"
                value={fiscalPeriod}
                onChange={(e) => setFiscalPeriod(e.target.value)}
                placeholder="Period (e.g. FY25)"
                className="w-full px-3 py-2 rounded-lg bg-black border border-neutral-800 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-emerald-500/60"
              />
            </div>

            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black border border-neutral-800 text-xs text-neutral-100 focus:outline-none focus:border-emerald-500/60"
            >
              <option value="annual">Annual Report</option>
              <option value="quarterly">Quarterly Results</option>
              <option value="investor_presentation">Investor Presentation</option>
              <option value="drhp">DRHP / IPO Filing</option>
              <option value="other">Other Financial Document</option>
            </select>

            {error && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Parsing, Chunking &amp; Analyzing...
                </>
              ) : (
                'Analyze & Index PDF'
              )}
            </button>
          </form>

          {/* Saved Reports */}
          <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-3">
              Uploaded Reports ({reports.length})
            </h3>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {reports.map((r) => (
                <div
                  key={r._id}
                  onClick={() => {
                    setSelectedReport(r);
                    setSearchParams({ id: r._id });
                  }}
                  className={`p-3 rounded-lg border cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                    selectedReport?._id === r._id
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-black border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-100 truncate">
                      {r.companyName}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {r.fiscalPeriod || r.reportType} • {r.pageCount} pgs
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleDelete(r._id);
                    }}
                    className="p-1.5 rounded-md text-neutral-500 hover:text-rose-400 hover:bg-neutral-900"
                    title="Delete report"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {reports.length === 0 && (
                <p className="text-xs text-neutral-600 text-center py-4">
                  Upload a PDF above to begin.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Report Executive Summary + RAG Chat */}
        <div className="lg:col-span-8 space-y-6">
          {!selectedReport ? (
            <div className="h-80 rounded-xl bg-[#0a0a0a] border border-dashed border-neutral-800 flex flex-col items-center justify-center text-center p-6">
              <FileText className="h-9 w-9 text-neutral-700 mb-3" />
              <p className="text-sm font-medium text-neutral-300">
                Select or upload a company financial report
              </p>
              <p className="text-xs text-neutral-500 mt-1 max-w-md">
                ArthaAI extracts financial tables, computes health scores, flags auditor risks, and lets you ask questions with exact page citations.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-xl bg-[#0a0a0a] border border-neutral-800 p-5 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {selectedReport.ticker && (
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                          {selectedReport.ticker}
                        </span>
                      )}
                      <span className="text-xs px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800">
                        {selectedReport.fiscalPeriod || selectedReport.reportType}
                      </span>
                      <span className="text-xs text-neutral-500 font-mono">
                        {selectedReport.pageCount} pgs • {selectedReport.chunkCount} chunks
                      </span>
                    </div>
                    <h2 className="text-xl font-bold tracking-tight text-white mt-2">
                      {selectedReport.companyName}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    {summary?.financialHealthScore && (
                      <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono font-semibold text-emerald-400">
                        Score: {summary.financialHealthScore}/10 ({summary.healthVerdict})
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/compare?reportIds=${encodeURIComponent(selectedReport._id)}${
                            selectedReport.ticker
                              ? `&symbols=${encodeURIComponent(selectedReport.ticker)}`
                              : ''
                          }`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#111111] hover:bg-[#1a1a1a] border border-neutral-800 text-xs font-medium text-neutral-200 flex items-center gap-1.5"
                    >
                      <GitCompare className="h-3.5 w-3.5 text-emerald-400" />
                      Compare Peers
                    </button>
                  </div>
                </div>

                {/* Extracted Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Revenue', val: formatCrores(metrics.revenueCr) },
                    { label: 'EBITDA', val: formatCrores(metrics.ebitdaCr) },
                    { label: 'Net Profit (PAT)', val: formatCrores(metrics.patCr) },
                    { label: 'OPM %', val: formatPct(metrics.opmPct) },
                    { label: 'PAT Growth YoY', val: formatPct(metrics.patGrowthYoYPct) },
                    { label: 'Total Debt', val: formatCrores(metrics.totalDebtCr) },
                    { label: 'Operating Cash Flow', val: formatCrores(metrics.cfoCr) },
                    { label: 'Debt / Equity', val: formatRatio(metrics.debtToEquity) },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="p-3 rounded-lg bg-black border border-neutral-800/90"
                    >
                      <div className="text-[11px] text-neutral-500">{m.label}</div>
                      <div className="text-sm font-mono tabular-nums font-semibold text-neutral-100 mt-0.5">
                        {m.val}
                      </div>
                    </div>
                  ))}
                </div>

                {summary && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-black border border-neutral-800">
                      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 mb-1.5">
                        Executive Takeaway
                      </h3>
                      <p className="text-sm text-neutral-300 leading-relaxed">
                        {summary.plainEnglishTakeaway || summary.businessOverview}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {summary.greenFlags?.length > 0 && (
                        <div className="p-4 rounded-lg bg-black border border-emerald-500/25">
                          <h4 className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 mb-2">
                            <CheckCircle2 className="h-4 w-4" />
                            Green Flags &amp; Strengths
                          </h4>
                          <ul className="space-y-1.5 text-xs text-neutral-300 list-disc pl-4">
                            {summary.greenFlags.map((g, idx) => (
                              <li key={idx}>{g}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {summary.redFlags?.length > 0 && (
                        <div className="p-4 rounded-lg bg-black border border-rose-500/25">
                          <h4 className="text-xs font-semibold text-rose-400 flex items-center gap-1.5 mb-2">
                            <AlertTriangle className="h-4 w-4" />
                            Red Flags &amp; Watchpoints
                          </h4>
                          <ul className="space-y-1.5 text-xs text-neutral-300 list-disc pl-4">
                            {summary.redFlags.map((rf, idx) => (
                              <li key={idx}>{rf}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <AnalystChatPanel
                key={selectedReport._id}
                mode="report"
                reportIds={[selectedReport._id]}
                tickers={selectedReport.ticker ? [selectedReport.ticker] : []}
                title={`RAG Analyst: ${selectedReport.companyName}`}
                subtitle="Answers grounded in your uploaded PDF with page-level citations"
                quickPrompts={[
                  'Explain the Revenue, EBITDA, and PAT performance in simple terms',
                  'What are the key risks, contingent liabilities, or auditor observations?',
                  'Is the company generating healthy operating cash flow vs net profit?',
                  'Compare this report against its top NSE sector peers',
                ]}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
