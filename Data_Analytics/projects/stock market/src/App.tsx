import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header, MobileTab } from './components/Header';
import { MarketOverview } from './components/MarketOverview';
import { StockDetail } from './components/StockDetail';
import { WatchlistPanel } from './components/WatchlistPanel';
import { DEFAULT_WATCHLIST, MAJOR_INDICES, POPULAR_STOCKS } from './constants/marketUniverse';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  fetchBatchQuotes,
  fetchChartHistory,
  fetchSingleQuote,
  searchSymbols,
} from './services/cnbcApi';
import {
  ChartSeries,
  ChartTimeframe,
  SearchResultItem,
  StockQuote,
  WatchlistEntry,
} from './types/market';

const AUTO_REFRESH_MS = 30_000;

export function App() {
  const [watchlist, setWatchlist] = useLocalStorage<WatchlistEntry[]>(
    'stockpulse.watchlist.v1',
    DEFAULT_WATCHLIST,
  );
  const [autoRefresh, setAutoRefresh] = useLocalStorage<boolean>(
    'stockpulse.autoRefresh.v1',
    true,
  );
  const [selectedSymbol, setSelectedSymbol] = useLocalStorage<string>(
    'stockpulse.selectedSymbol.v1',
    'AAPL',
  );
  const [timeframe, setTimeframe] = useLocalStorage<ChartTimeframe>(
    'stockpulse.timeframe.v1',
    '1D',
  );

  const [activeTab, setActiveTab] = useState<MobileTab>('overview');

  // Market overview quotes (indices + popular + watchlist)
  const [quotesBySymbol, setQuotesBySymbol] = useState<Record<string, StockQuote>>({});
  const [overviewLoading, setOverviewLoading] = useState<boolean>(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  // Selected stock detail state (handles symbols outside default universe too)
  const [detailQuote, setDetailQuote] = useState<StockQuote | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Chart state
  const [chartSeries, setChartSeries] = useState<ChartSeries | null>(null);
  const [chartLoading, setChartLoading] = useState<boolean>(true);
  const [chartError, setChartError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchTrigger, setSearchTrigger] = useState<number>(0);

  const detailSectionRef = useRef<HTMLDivElement>(null);
  const watchlistRef = useRef<WatchlistEntry[]>(watchlist);
  const quotesRef = useRef<Record<string, StockQuote>>(quotesBySymbol);
  const selectedSymbolRef = useRef<string>(selectedSymbol);

  watchlistRef.current = watchlist;
  quotesRef.current = quotesBySymbol;
  selectedSymbolRef.current = selectedSymbol;

  const watchlistSymbols = useMemo(
    () => new Set(watchlist.map((w) => w.symbol)),
    [watchlist],
  );

  const loadMarketQuotes = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const allSymbols = Array.from(
        new Set([
          ...MAJOR_INDICES.map((i) => i.symbol),
          ...POPULAR_STOCKS.map((s) => s.symbol),
          ...watchlistRef.current.map((w) => w.symbol),
          selectedSymbolRef.current,
        ]),
      );

      const quotes = await fetchBatchQuotes(allSymbols);
      const map: Record<string, StockQuote> = {};
      for (const q of quotes) {
        map[q.symbol] = q;
      }

      setQuotesBySymbol((prev) => ({ ...prev, ...map }));
      if (map[selectedSymbolRef.current]) {
        setDetailQuote(map[selectedSymbolRef.current]);
        setDetailError(null);
      }
      setLastUpdated(Date.now());
    } catch (err) {
      setOverviewError(
        err instanceof Error ? err.message : 'Unable to fetch market overview quotes.',
      );
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadSelectedDetail = useCallback(
    async (symbol: string) => {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const q = await fetchSingleQuote(symbol);
        setDetailQuote(q);
        setQuotesBySymbol((prev) => ({ ...prev, [q.symbol]: q }));
        setLastUpdated(Date.now());
      } catch (err) {
        setDetailError(
          err instanceof Error ? err.message : `Unable to load quote for ${symbol}.`,
        );
      } finally {
        setDetailLoading(false);
      }
    },
    [],
  );

  const loadChart = useCallback(async (symbol: string, tf: ChartTimeframe) => {
    setChartLoading(true);
    setChartError(null);
    setChartSeries((prev) =>
      prev && prev.symbol === symbol && prev.timeframe === tf ? prev : null,
    );
    try {
      const series = await fetchChartHistory(symbol, tf);
      setChartSeries(series);
    } catch (err) {
      setChartSeries(null);
      setChartError(
        err instanceof Error ? err.message : `Unable to load ${tf} chart for ${symbol}.`,
      );
    } finally {
      setChartLoading(false);
    }
  }, []);

  // Initial market quotes load
  useEffect(() => {
    void loadMarketQuotes();
  }, [loadMarketQuotes]);

  // Load detail when selectedSymbol changes
  useEffect(() => {
    const cached = quotesRef.current[selectedSymbol];
    if (cached) {
      setDetailQuote(cached);
      setDetailError(null);
    } else {
      setDetailQuote(null);
      void loadSelectedDetail(selectedSymbol);
    }
  }, [selectedSymbol, loadSelectedDetail]);

  // Load chart whenever symbol or timeframe changes
  useEffect(() => {
    void loadChart(selectedSymbol, timeframe);
  }, [selectedSymbol, timeframe, loadChart]);

  // Auto-refresh timer
  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void loadMarketQuotes();
      if (timeframe === '1D') {
        void loadChart(selectedSymbol, '1D');
      }
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(id);
  }, [autoRefresh, loadMarketQuotes, loadChart, selectedSymbol, timeframe]);

  // Debounced search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const items = await searchSymbols(trimmed);
        if (!cancelled) {
          setSearchResults(items);
        }
      } catch (err) {
        if (!cancelled) {
          setSearchError(
            err instanceof Error ? err.message : 'Symbol search failed. Please retry.',
          );
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchTrigger]);

  const handleSelectSymbol = useCallback(
    (symbol: string) => {
      setSelectedSymbol(symbol);
      setActiveTab('details');
      // Smoothly bring detail panel into view on wide screens
      if (window.innerWidth >= 1280) {
        detailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [setSelectedSymbol],
  );

  const handleToggleWatchlist = useCallback(
    (quote: StockQuote) => {
      setWatchlist((prev) => {
        const exists = prev.some((item) => item.symbol === quote.symbol);
        if (exists) {
          return prev.filter((item) => item.symbol !== quote.symbol);
        }
        return [
          { symbol: quote.symbol, name: quote.name, addedAt: Date.now() },
          ...prev,
        ];
      });
    },
    [setWatchlist],
  );

  const handleRemoveFromWatchlist = useCallback(
    (symbol: string) => {
      setWatchlist((prev) => prev.filter((item) => item.symbol !== symbol));
    },
    [setWatchlist],
  );

  const handleManualRefresh = useCallback(() => {
    void loadMarketQuotes();
    void loadSelectedDetail(selectedSymbol);
    void loadChart(selectedSymbol, timeframe);
  }, [loadMarketQuotes, loadSelectedDetail, loadChart, selectedSymbol, timeframe]);

  const indices = useMemo(
    () =>
      MAJOR_INDICES.map((m) => quotesBySymbol[m.symbol]).filter(
        (q): q is StockQuote => Boolean(q),
      ),
    [quotesBySymbol],
  );

  const popularStocks = useMemo(
    () =>
      POPULAR_STOCKS.map((m) => quotesBySymbol[m.symbol]).filter(
        (q): q is StockQuote => Boolean(q),
      ),
    [quotesBySymbol],
  );

  const gainers = useMemo(
    () =>
      popularStocks
        .filter((s) => (s.changePct ?? 0) > 0)
        .sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0))
        .slice(0, 5),
    [popularStocks],
  );

  const losers = useMemo(
    () =>
      popularStocks
        .filter((s) => (s.changePct ?? 0) < 0)
        .sort((a, b) => (a.changePct ?? 0) - (b.changePct ?? 0))
        .slice(0, 5),
    [popularStocks],
  );

  return (
    <div className="min-h-screen bg-[#070a10] text-slate-100 flex flex-col">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchResults={searchResults}
        isSearching={isSearching}
        searchError={searchError}
        onSelectSymbol={handleSelectSymbol}
        onRetrySearch={() => setSearchTrigger((n) => n + 1)}
        lastUpdated={lastUpdated}
        isRefreshing={overviewLoading || detailLoading || chartLoading}
        onRefresh={handleManualRefresh}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        watchlistCount={watchlist.length}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Primary Workspace (Details + Market Overview) */}
          <div className="space-y-6 xl:col-span-9">
            <div
              ref={detailSectionRef}
              className={activeTab === 'details' ? 'block' : 'hidden xl:block'}
            >
              <StockDetail
                symbol={selectedSymbol}
                quote={detailQuote}
                isQuoteLoading={detailLoading}
                quoteError={detailError}
                onRetryQuote={() => void loadSelectedDetail(selectedSymbol)}
                chartSeries={chartSeries}
                timeframe={timeframe}
                onTimeframeChange={setTimeframe}
                isChartLoading={chartLoading}
                chartError={chartError}
                onRetryChart={() => void loadChart(selectedSymbol, timeframe)}
                isInWatchlist={watchlistSymbols.has(selectedSymbol)}
                onToggleWatchlist={handleToggleWatchlist}
                onBackToOverview={() => setActiveTab('overview')}
              />
            </div>

            <div className={activeTab === 'overview' ? 'block' : 'hidden xl:block'}>
              <MarketOverview
                indices={indices}
                stocks={popularStocks}
                gainers={gainers}
                losers={losers}
                isLoading={overviewLoading}
                error={overviewError}
                onRetry={() => void loadMarketQuotes()}
                selectedSymbol={selectedSymbol}
                onSelectSymbol={handleSelectSymbol}
                watchlistSymbols={watchlistSymbols}
                onToggleWatchlist={handleToggleWatchlist}
              />
            </div>
          </div>

          {/* Right Watchlist Column (Desktop) / Watchlist Tab (Mobile/Tablet) */}
          <div
            className={`xl:col-span-3 ${
              activeTab === 'watchlist' ? 'block' : 'hidden xl:block'
            }`}
          >
            <div className="xl:sticky xl:top-20 space-y-4">
              <WatchlistPanel
                entries={watchlist}
                quotesBySymbol={quotesBySymbol}
                selectedSymbol={selectedSymbol}
                onSelectSymbol={handleSelectSymbol}
                onRemoveSymbol={handleRemoveFromWatchlist}
                onRestoreDefaults={() => setWatchlist(DEFAULT_WATCHLIST)}
                isLoading={overviewLoading}
              />

              <div className="rounded-2xl border border-slate-800/70 bg-[#0d131f]/70 p-4 text-xs text-slate-400">
                <p className="font-semibold text-slate-200">About StockPulse Data</p>
                <p className="mt-1.5 leading-relaxed text-slate-500">
                  100% browser-only dashboard with zero API keys, zero backend servers, and zero accounts.
                  Watchlist &amp; refresh preferences persist locally in <code className="text-slate-300">localStorage</code>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
