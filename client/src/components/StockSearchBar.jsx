import { useEffect, useRef, useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function StockSearchBar({
  onSelect,
  placeholder = 'Search any NSE/BSE stock (e.g., RELIANCE, TCS, HDFCBANK, Zomato)...',
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiFetch(`/api/stocks/search?q=${encodeURIComponent(query.trim())}`);
        setResults(data.stocks || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  function handlePick(stock) {
    setOpen(false);
    setQuery(stock.short ? `${stock.short} — ${stock.name}` : stock.symbol);
    onSelect(stock);
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="h-4 w-4 text-neutral-500 absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-black border border-neutral-800 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-emerald-500/70 focus:ring-1 focus:ring-emerald-500/30 transition-colors"
        />
        {loading && <Loader2 className="h-4 w-4 text-emerald-400 animate-spin absolute right-3.5" />}
      </div>

      {open && results.length > 0 && (
        <div className="absolute z-30 mt-1.5 w-full max-h-72 overflow-y-auto rounded-xl bg-[#0a0a0a] border border-neutral-800 shadow-2xl divide-y divide-neutral-800/80">
          {results.map((stock) => (
            <button
              key={stock.symbol}
              type="button"
              onClick={() => handlePick(stock)}
              className="w-full px-4 py-2.5 text-left hover:bg-neutral-900 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                    {stock.short || stock.symbol}
                  </span>
                  <span className="text-sm font-medium text-neutral-100 truncate">
                    {stock.name}
                  </span>
                </div>
              </div>
              <span className="text-[11px] text-neutral-500 shrink-0">
                {stock.sector} • {stock.exchange || 'NSE'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
