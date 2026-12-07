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

export function RevenuePatChart({ data = [], title = 'Revenue vs PAT (₹ Crores)' }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 rounded-xl bg-[#0a0a0a] border border-neutral-800 flex items-center justify-center text-xs text-neutral-500">
        No multi-period chart data available.
      </div>
    );
  }

  const ordered = [...data].sort((a, b) => (a.endDate || '').localeCompare(b.endDate || ''));

  return (
    <div className="p-5 rounded-xl bg-[#0a0a0a] border border-neutral-800">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-4">{title}</h4>
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={ordered} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" vertical={false} />
            <XAxis dataKey="period" stroke="#737373" fontSize={11} tickLine={false} axisLine={false} />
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
            <Bar dataKey="patCr" name="Net Profit / PAT (₹ Cr)" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
