import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bookmark,
  Clock,
  LayoutDashboard,
  LineChart,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { SearchResultItem } from '../types/market';

export type MobileTab = 'overview' | 'details' | 'watchlist';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchResults: SearchResultItem[];
  isSearching: boolean;
  searchError: string | null;
  onSelectSymbol: (symbol: string) => void;
  onRetrySearch: () => void;
  lastUpdated: number | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  watchlistCount: number;
}

export function Header({
  searchQuery,
  onSearchChange,
  searchResults,
  isSearching,
  searchError,
  onSelectSymbol,
  onRetrySearch,
  lastUpdated,
  isRefreshing,
  onRefresh,
  autoRefresh,
  onToggleAutoRefresh,
  activeTab,
  onTabChange,
  watchlistCount,
}: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const showDropdown = dropdownOpen && searchQuery.trim().length > 0;

  const formattedUpdated = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Not yet synced';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070a10]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-sm shadow-emerald-950/40 transition group-hover:border-emerald-400/50">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">StockPulse</span>
                <span className="hidden rounded border border-slate-700/80 bg-slate-800/70 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 sm:inline-block">
                  Keyless Feed
                </span>
              </div>
              <p className="text-[11px] text-slate-400">US &amp; Global Equities Terminal</p>
            </div>
          </button>

          {/* Search */}
          <div ref={containerRef} className="relative order-3 w-full md:order-2 md:max-w-md lg:max-w-lg">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setDropdownOpen(false);
                  } else if (e.key === 'Enter' && searchResults.length > 0) {
                    onSelectSymbol(searchResults[0].symbol);
                    setDropdownOpen(false);
                  }
                }}
                placeholder="Search ticker or company (AAPL, NVDA)..."
                aria-label="Search stocks by company name or ticker symbol"
                className="w-full rounded-xl border border-slate-800 bg-[#0d131f] py-2 pl-9 pr-9 text-sm text-slate-100 placeholder-slate-500 transition focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setDropdownOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {showDropdown && (
              <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-800 bg-[#0d131f] shadow-2xl shadow-black/70">
                {isSearching ? (
                  <div className="flex items-center gap-2.5 px-4 py-4 text-xs text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                    Searching public symbol directory...
                  </div>
                ) : searchError ? (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-rose-300">
                    <span>{searchError}</span>
                    <button
                      type="button"
                      onClick={onRetrySearch}
                      className="rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium hover:bg-rose-500/20 cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="px-4 py-5 text-center">
                    <p className="text-sm font-medium text-slate-300">No matching symbols found</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try another company name or ticker symbol like AAPL, TSLA, or SPY.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-800/60">
                    {searchResults.map((item) => (
                      <li key={`${item.symbol}-${item.exchange}`}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSymbol(item.symbol);
                            setDropdownOpen(false);
                          }}
                          className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-slate-800/50 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-semibold text-white">
                                {item.symbol}
                              </span>
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                                {item.issueType}
                              </span>
                            </div>
                            <p className="truncate text-xs text-slate-400">{item.name}</p>
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-500">
                            {item.exchange || item.countryCode}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Sync Status & Refresh Controls */}
          <div className="order-2 flex items-center gap-2 md:order-3">
            <div className="hidden items-center gap-1.5 rounded-lg border border-slate-800/90 bg-[#0d131f] px-2.5 py-1.5 text-xs text-slate-400 sm:flex">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span className="tabular-nums">Updated {formattedUpdated}</span>
            </div>

            <button
              type="button"
              onClick={onToggleAutoRefresh}
              title="Toggle 30-second background refresh"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                autoRefresh
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-800 bg-[#0d131f] text-slate-400 hover:text-slate-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  autoRefresh ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                }`}
              />
              <span className="hidden sm:inline">Auto 30s</span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700/70 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 border-t border-slate-800/70 py-2 xl:hidden"
        >
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
            Markets
          </button>
          <button
            type="button"
            onClick={() => onTabChange('details')}
            className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              activeTab === 'details'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            <LineChart className="h-3.5 w-3.5 shrink-0" />
            Details
          </button>
          <button
            type="button"
            onClick={() => onTabChange('watchlist')}
            className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              activeTab === 'watchlist'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5 shrink-0" />
            Watchlist
            <span className="rounded-full bg-slate-700 px-1.5 py-0.2 text-[10px] tabular-nums text-slate-200">
              {watchlistCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
