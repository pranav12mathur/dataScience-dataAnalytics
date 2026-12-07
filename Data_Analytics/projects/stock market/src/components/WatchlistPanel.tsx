import { ArrowDownRight, ArrowUpRight, Bookmark, RotateCcw, Trash2 } from 'lucide-react';
import { StockQuote, WatchlistEntry } from '../types/market';

interface WatchlistPanelProps {
  entries: WatchlistEntry[];
  quotesBySymbol: Record<string, StockQuote>;
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  onRemoveSymbol: (symbol: string) => void;
  onRestoreDefaults: () => void;
  isLoading: boolean;
}

export function WatchlistPanel({
  entries,
  quotesBySymbol,
  selectedSymbol,
  onSelectSymbol,
  onRemoveSymbol,
  onRestoreDefaults,
  isLoading,
}: WatchlistPanelProps) {
  return (
    <aside
      aria-labelledby="watchlist-heading"
      className="rounded-2xl border border-slate-800/80 bg-[#0d131f] p-4 shadow-xl shadow-black/25"
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-emerald-500/12 p-1.5 text-emerald-400">
            <Bookmark className="h-4 w-4" />
          </div>
          <div>
            <h2 id="watchlist-heading" className="text-sm font-semibold text-white">
              Watchlist
            </h2>
            <p className="text-[11px] text-slate-500">Saved locally in your browser</p>
          </div>
        </div>
        <span className="rounded-full border border-slate-800 bg-[#090d16] px-2 py-0.5 font-mono text-xs tabular-nums text-slate-300">
          {entries.length}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#090d16]/70 px-4 py-8 text-center">
          <Bookmark className="mx-auto h-6 w-6 text-slate-600" />
          <p className="mt-2.5 text-sm font-medium text-slate-300">Your watchlist is empty</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Click the bookmark icon on any stock card or detail view to track it here across sessions.
          </p>
          <button
            type="button"
            onClick={onRestoreDefaults}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Load Starter Stocks
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-800/60">
          {entries.map((entry) => {
            const quote = quotesBySymbol[entry.symbol];
            const isSelected = selectedSymbol === entry.symbol;
            const isUp = quote?.direction === 'UP';
            const isDown = quote?.direction === 'DOWN';

            return (
              <li key={entry.symbol} className="py-1.5 first:pt-0 last:pb-0">
                <div
                  className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition ${
                    isSelected
                      ? 'bg-slate-800/80 ring-1 ring-emerald-500/40'
                      : 'hover:bg-slate-800/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSymbol(entry.symbol)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-sm font-bold text-white">
                        {entry.symbol}
                      </span>
                      {quote && !quote.isRealTime && (
                        <span className="rounded bg-amber-500/15 px-1 py-0.2 text-[9px] font-medium text-amber-300">
                          DLY
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-slate-400">
                      {quote?.name || entry.name}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectSymbol(entry.symbol)}
                    className="shrink-0 text-right cursor-pointer"
                  >
                    {quote ? (
                      <>
                        <p className="font-mono text-sm font-semibold tabular-nums text-white">
                          {quote.type === 'INDEX' ? '' : '$'}
                          {quote.lastFormatted}
                        </p>
                        <p
                          className={`inline-flex items-center justify-end gap-0.5 font-mono text-[11px] font-medium tabular-nums ${
                            isUp ? 'text-emerald-400' : isDown ? 'text-rose-400' : 'text-slate-400'
                          }`}
                        >
                          {isUp && <ArrowUpRight className="h-3 w-3" />}
                          {isDown && <ArrowDownRight className="h-3 w-3" />}
                          {quote.changePctFormatted}
                        </p>
                      </>
                    ) : isLoading ? (
                      <div className="space-y-1">
                        <div className="ml-auto h-4 w-14 animate-pulse rounded bg-slate-800" />
                        <div className="ml-auto h-3 w-10 animate-pulse rounded bg-slate-800/80" />
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">—</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveSymbol(entry.symbol)}
                    aria-label={`Remove ${entry.symbol} from watchlist`}
                    title={`Remove ${entry.symbol}`}
                    className="rounded-lg p-1.5 text-slate-500 opacity-70 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
