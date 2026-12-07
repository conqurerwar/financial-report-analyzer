import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  FileText,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/stocks', label: 'Stock Explorer', icon: TrendingUp },
  { to: '/reports', label: 'Report Analyzer', icon: FileText },
  { to: '/compare', label: 'Peer Compare', icon: GitCompare },
];

export default function Layout() {
  const { user, logout, updateExperienceLevel } = useAuth();

  return (
    <div className="min-h-screen bg-black text-neutral-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#070707] border-b lg:border-b-0 lg:border-r border-neutral-800/90 flex flex-col justify-between shrink-0">
        <div>
          <div className="px-5 py-5 border-b border-neutral-800/90 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-neutral-900 border border-neutral-700/80 flex items-center justify-center text-emerald-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold tracking-tight text-white flex items-center gap-2 text-sm">
                ArthaAI
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  NSE/BSE
                </span>
              </div>
              <p className="text-[11px] text-neutral-500">Institutional Equity Desk</p>
            </div>
          </div>

          <div className="px-4 pt-4 pb-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-600 px-1.5">
              Workspace
            </p>
          </div>
          <nav className="px-3 pb-3 space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-[#121212] text-white border border-neutral-700/80 shadow-[inset_2px_0_0_0_#10b981]'
                      : 'text-neutral-400 hover:text-neutral-100 hover:bg-[#0e0e0e] border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Experience Level Selector */}
          <div className="px-3.5 py-3 mx-3 mt-1 rounded-xl bg-black border border-neutral-800">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-400 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              Analyst Depth
            </div>
            <div className="grid grid-cols-3 gap-1">
              {['beginner', 'intermediate', 'pro'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => updateExperienceLevel(lvl)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                    user?.experienceLevel === lvl
                      ? 'bg-emerald-500 text-black font-semibold'
                      : 'bg-neutral-900 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-neutral-800/90 flex items-center justify-between gap-2 bg-[#050505]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-neutral-200 truncate">{user?.name}</p>
            <p className="text-[11px] text-neutral-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Log out"
            className="p-2 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-neutral-900 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto bg-black">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
