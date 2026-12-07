import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  Flame,
  Globe,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { SECTOR_BY_SYMBOL } from '../constants/marketUniverse';
import { StockQuote } from '../types/market';
import { ErrorState } from './ErrorState';
import { IndexStripSkeleton, StockGridSkeleton } from './Skeletons';

interface MarketOverviewProps {
  indices: StockQuote[];
  stocks: StockQuote[];
  gainers: StockQuote[];
  losers: StockQuote[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  watchlistSymbols: Set<string>;
  onToggleWatchlist: (quote: StockQuote) => void;
}

type SortOption = 'default' | 'gainers' | 'losers' | 'price_desc';

function ChangeBadge({
  changePctFormatted,
  direction,
}: {
  changePctFormatted: string;
  direction: StockQuote['direction'];
}) {
  const isUp = direction === 'UP';
  const isDown = direction === 'DOWN';

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
        isUp
          ? 'bg-emerald-500/12 text-emerald-400 border border-emerald-500/25'
          : isDown
            ? 'bg-rose-500/12 text-rose-400 border border-rose-500/25'
            : 'bg-slate-800 text-slate-300 border border-slate-700'
      }`}
    >
      {isUp && <ArrowUpRight className="h-3.5 w-3.5" />}
      {isDown && <ArrowDownRight className="h-3.5 w-3.5" />}
      {changePctFormatted}
    </span>
  );
}

export function MarketOverview({
  indices,
  stocks,
  gainers,
  losers,
  isLoading,
  error,
  onRetry,
  selectedSymbol,
  onSelectSymbol,
  watchlistSymbols,
  onToggleWatchlist,
}: MarketOverviewProps) {
  const [sectorFilter, setSectorFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const sectors = useMemo(() => {
    const set = new Set<string>();
    for (const s of stocks) {
      const sec = SECTOR_BY_SYMBOL[s.symbol];
      if (sec) set.add(sec);
    }
    return ['All', ...Array.from(set)];
  }, [stocks]);

  const filteredStocks = useMemo(() => {
    const list =
      sectorFilter === 'All'
        ? [...stocks]
        : stocks.filter((s) => SECTOR_BY_SYMBOL[s.symbol] === sectorFilter);

    if (sortBy === 'gainers') {
      list.sort((a, b) => (b.changePct ?? -Infinity) - (a.changePct ?? -Infinity));
    } else if (sortBy === 'losers') {
      list.sort((a, b) => (a.changePct ?? Infinity) - (b.changePct ?? Infinity));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.last ?? -Infinity) - (a.last ?? -Infinity));
    }
    return list;
  }, [stocks, sectorFilter, sortBy]);

  return (
    <div className="space-y-6">
      {error && <ErrorState message={error} onRetry={onRetry} />}

      {/* Major Market Indices */}
      <section aria-labelledby="indices-heading">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-emerald-400" />
            <h2 id="indices-heading" className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
              Major US Market Indices
            </h2>
          </div>
          <span className="text-xs text-slate-500">Click any index to view chart</span>
        </div>

        {isLoading && indices.length === 0 ? (
          <IndexStripSkeleton />
        ) : indices.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#0d131f] p-5 text-center text-xs text-slate-400">
            Index quotes are currently unavailable.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {indices.map((idx) => {
              const isSelected = selectedSymbol === idx.symbol;
              const isUp = idx.direction === 'UP';
              const isDown = idx.direction === 'DOWN';

              return (
                <button
                  key={idx.symbol}
                  type="button"
                  onClick={() => onSelectSymbol(idx.symbol)}
                  className={`group rounded-xl border p-4 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500/60 bg-[#101929] shadow-lg shadow-emerald-950/20'
                      : 'border-slate-800/80 bg-[#0d131f] hover:border-slate-700 hover:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-slate-300">
                          {idx.shortName}
                        </span>
                        {!idx.isRealTime && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300">
                            Delayed
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">{idx.symbol}</p>
                    </div>
                    <ChangeBadge
                      changePctFormatted={idx.changePctFormatted}
                      direction={idx.direction}
                    />
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xl font-bold tabular-nums text-white">
                      {idx.lastFormatted}
                    </span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isUp ? 'text-emerald-400' : isDown ? 'text-rose-400' : 'text-slate-400'
                      }`}
                    >
                      {idx.changeFormatted}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Top Gainers & Losers from Tracked Universe */}
      <section aria-labelledby="movers-heading" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Top Gainers */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d131f] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-emerald-500/12 p-1.5 text-emerald-400">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h2 id="movers-heading" className="text-sm font-semibold text-white">
                  Top Gainers
                </h2>
                <p className="text-[11px] text-slate-500">Among tracked US market leaders</p>
              </div>
            </div>
          </div>

          {isLoading && stocks.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-11 animate-pulse rounded-lg bg-slate-800/60" />
              ))}
            </div>
          ) : gainers.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No positive movers in the tracked universe right now.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {gainers.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => onSelectSymbol(item.symbol)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 px-2 rounded-lg text-left transition hover:bg-slate-800/40 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-white">
                        {item.symbol}
                      </span>
                      <span className="truncate text-xs text-slate-400">{item.name}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-sm font-medium tabular-nums text-slate-200">
                      ${item.lastFormatted}
                    </span>
                    <ChangeBadge
                      changePctFormatted={item.changePctFormatted}
                      direction={item.direction}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Top Losers */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d131f] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-rose-500/12 p-1.5 text-rose-400">
                <TrendingDown className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Top Losers</h2>
                <p className="text-[11px] text-slate-500">Among tracked US market leaders</p>
              </div>
            </div>
          </div>

          {isLoading && stocks.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-11 animate-pulse rounded-lg bg-slate-800/60" />
              ))}
            </div>
          ) : losers.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No declining stocks in the tracked universe right now.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {losers.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => onSelectSymbol(item.symbol)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 px-2 rounded-lg text-left transition hover:bg-slate-800/40 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-white">
                        {item.symbol}
                      </span>
                      <span className="truncate text-xs text-slate-400">{item.name}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-sm font-medium tabular-nums text-slate-200">
                      ${item.lastFormatted}
                    </span>
                    <ChangeBadge
                      changePctFormatted={item.changePctFormatted}
                      direction={item.direction}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Popular Stocks Grid */}
      <section aria-labelledby="popular-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-emerald-400" />
            <h2 id="popular-heading" className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
              Popular US Equities
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-slate-500">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-slate-800 bg-[#0d131f] px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
            >
              <option value="default">Featured Order</option>
              <option value="gainers">% Change (High → Low)</option>
              <option value="losers">% Change (Low → High)</option>
              <option value="price_desc">Price (High → Low)</option>
            </select>
          </div>
        </div>

        {/* Sector filter pills */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {sectors.map((sector) => (
            <button
              key={sector}
              type="button"
              onClick={() => setSectorFilter(sector)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                sectorFilter === sector
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border border-slate-800/80 bg-[#0d131f] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {sector}
            </button>
          ))}
        </div>

        {isLoading && stocks.length === 0 ? (
          <StockGridSkeleton count={12} />
        ) : filteredStocks.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#0d131f] p-8 text-center">
            <p className="text-sm font-medium text-slate-300">No equities match this filter</p>
            <button
              type="button"
              onClick={() => setSectorFilter('All')}
              className="mt-2 text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
            >
              Reset sector filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {filteredStocks.map((stock) => {
              const isSelected = selectedSymbol === stock.symbol;
              const isWatched = watchlistSymbols.has(stock.symbol);
              const isUp = stock.direction === 'UP';
              const isDown = stock.direction === 'DOWN';

              return (
                <div
                  key={stock.symbol}
                  className={`group relative rounded-xl border p-4 transition ${
                    isSelected
                      ? 'border-emerald-500/60 bg-[#101929] shadow-lg shadow-emerald-950/20'
                      : 'border-slate-800/80 bg-[#0d131f] hover:border-slate-700 hover:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSymbol(stock.symbol)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white group-hover:text-emerald-300 transition">
                          {stock.symbol}
                        </span>
                        <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-400">
                          {stock.exchange}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-400">{stock.name}</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(stock)}
                      aria-label={
                        isWatched
                          ? `Remove ${stock.symbol} from watchlist`
                          : `Add ${stock.symbol} to watchlist`
                      }
                      title={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
                      className={`rounded-lg border p-1.5 transition cursor-pointer ${
                        isWatched
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                          : 'border-slate-800 bg-slate-900/60 text-slate-500 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isWatched ? 'fill-emerald-400' : ''}`} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectSymbol(stock.symbol)}
                    className="mt-4 flex w-full items-end justify-between gap-2 text-left cursor-pointer"
                  >
                    <div>
                      <span className="font-mono text-lg font-bold tabular-nums text-white">
                        ${stock.lastFormatted}
                      </span>
                      <p
                        className={`font-mono text-[11px] tabular-nums ${
                          isUp ? 'text-emerald-400' : isDown ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {stock.changeFormatted} today
                      </p>
                    </div>
                    <ChangeBadge
                      changePctFormatted={stock.changePctFormatted}
                      direction={stock.direction}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
