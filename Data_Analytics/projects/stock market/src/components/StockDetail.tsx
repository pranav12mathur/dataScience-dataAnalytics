import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Clock,
  Database,
  Info,
  RefreshCw,
} from 'lucide-react';
import { SECTOR_BY_SYMBOL } from '../constants/marketUniverse';
import { ChartSeries, ChartTimeframe, StockQuote } from '../types/market';
import { ErrorState } from './ErrorState';
import { PriceChart } from './PriceChart';
import { ChartSkeleton, StockDetailSkeleton } from './Skeletons';

const TIMEFRAMES: ChartTimeframe[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'];

interface StockDetailProps {
  symbol: string;
  quote: StockQuote | null;
  isQuoteLoading: boolean;
  quoteError: string | null;
  onRetryQuote: () => void;
  chartSeries: ChartSeries | null;
  timeframe: ChartTimeframe;
  onTimeframeChange: (tf: ChartTimeframe) => void;
  isChartLoading: boolean;
  chartError: string | null;
  onRetryChart: () => void;
  isInWatchlist: boolean;
  onToggleWatchlist: (quote: StockQuote) => void;
  onBackToOverview?: () => void;
}

function formatMarketStatus(status: string): { label: string; tone: string } {
  switch (status) {
    case 'REG_MKT':
      return {
        label: 'Market Open',
        tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      };
    case 'PRE_MKT':
      return {
        label: 'Pre-Market',
        tone: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
      };
    case 'POST_MKT':
      return {
        label: 'After Hours',
        tone: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
      };
    case 'CLOSED':
      return {
        label: 'Market Closed',
        tone: 'border-slate-700 bg-slate-800/80 text-slate-300',
      };
    default:
      return {
        label: status.replace(/_/g, ' '),
        tone: 'border-slate-700 bg-slate-800/80 text-slate-300',
      };
  }
}

export function StockDetail({
  symbol,
  quote,
  isQuoteLoading,
  quoteError,
  onRetryQuote,
  chartSeries,
  timeframe,
  onTimeframeChange,
  isChartLoading,
  chartError,
  onRetryChart,
  isInWatchlist,
  onToggleWatchlist,
  onBackToOverview,
}: StockDetailProps) {
  if (isQuoteLoading && !quote) {
    return <StockDetailSkeleton />;
  }

  if (quoteError && !quote) {
    return (
      <div className="space-y-4">
        {onBackToOverview && (
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Markets
          </button>
        )}
        <ErrorState
          title={`Could not load ${symbol}`}
          message={quoteError}
          onRetry={onRetryQuote}
        />
      </div>
    );
  }

  if (!quote) {
    return null;
  }

  const isUp = quote.direction === 'UP';
  const isDown = quote.direction === 'DOWN';
  const isIndex = quote.type === 'INDEX';
  const sector = SECTOR_BY_SYMBOL[quote.symbol];
  const mktBadge = formatMarketStatus(quote.marketStatus);

  // Compute period return strictly from actual returned chart bars for the active symbol & timeframe
  let periodReturn: { diff: number; pct: number } | null = null;
  if (
    !isChartLoading &&
    chartSeries &&
    chartSeries.symbol === quote.symbol &&
    chartSeries.timeframe === timeframe &&
    chartSeries.points.length >= 2
  ) {
    const start =
      timeframe === '1D' && quote.previousClose !== null
        ? quote.previousClose
        : chartSeries.points[0].close;
    const end = chartSeries.points[chartSeries.points.length - 1].close;
    if (start !== 0) {
      periodReturn = {
        diff: end - start,
        pct: ((end - start) / start) * 100,
      };
    }
  }

  const metrics: Array<{ label: string; value: string }> = [
    {
      label: 'Open',
      value: quote.open !== null ? `${isIndex ? '' : '$'}${quote.open.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '',
    },
    {
      label: 'Day High',
      value: quote.high !== null ? `${isIndex ? '' : '$'}${quote.high.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '',
    },
    {
      label: 'Day Low',
      value: quote.low !== null ? `${isIndex ? '' : '$'}${quote.low.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '',
    },
    {
      label: 'Prev Close',
      value: quote.previousClose !== null ? `${isIndex ? '' : '$'}${quote.previousClose.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '',
    },
    { label: 'Volume', value: quote.volumeAlt || quote.volume },
    { label: '10D Avg Vol', value: quote.tenDayAvgVol },
    {
      label: '52W High',
      value:
        quote.yearHigh !== null
          ? `${isIndex ? '' : '$'}${quote.yearHigh.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${quote.yearHighDate ? ` (${quote.yearHighDate})` : ''}`
          : '',
    },
    {
      label: '52W Low',
      value:
        quote.yearLow !== null
          ? `${isIndex ? '' : '$'}${quote.yearLow.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${quote.yearLowDate ? ` (${quote.yearLowDate})` : ''}`
          : '',
    },
    { label: 'Market Cap', value: quote.marketCap },
    { label: 'P/E Ratio', value: quote.pe },
    { label: 'Forward P/E', value: quote.forwardPe },
    { label: 'EPS (TTM)', value: quote.eps ? `$${quote.eps}` : '' },
    { label: 'Dividend Yield', value: quote.dividendYield },
    { label: 'Beta', value: quote.beta },
    { label: 'Revenue (TTM)', value: quote.revenueTtm },
    { label: 'ROE (TTM)', value: quote.roeTtm },
    { label: 'Gross Margin', value: quote.grossMarginTtm },
    { label: 'Net Margin', value: quote.netProfitMarginTtm },
    { label: 'Shares Out', value: quote.sharesOut },
    { label: 'Next Earnings', value: quote.nextEarningsDate },
  ].filter((m) => Boolean(m.value));

  return (
    <section
      aria-labelledby="detail-heading"
      className="rounded-2xl border border-slate-800/80 bg-[#0d131f] p-4 sm:p-6 shadow-xl shadow-black/30"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {onBackToOverview && (
            <button
              type="button"
              onClick={onBackToOverview}
              className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white xl:hidden cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Markets
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <h1 id="detail-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {quote.name}
            </h1>
            <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-xs font-semibold text-slate-200">
              {quote.symbol}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded border border-slate-800 bg-[#090d16] px-2 py-0.5 text-slate-400">
              {quote.exchange} · {quote.currency}
            </span>
            {sector && (
              <span className="rounded border border-slate-800 bg-[#090d16] px-2 py-0.5 text-slate-400">
                {sector}
              </span>
            )}
            <span className={`rounded border px-2 py-0.5 font-medium ${mktBadge.tone}`}>
              {mktBadge.label}
            </span>
            <span
              className={`rounded border px-2 py-0.5 font-medium ${
                quote.isRealTime
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              }`}
            >
              {quote.isRealTime ? 'Real-Time Last Sale (Polled)' : 'Delayed Quote'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRetryQuote}
            title="Refresh quote"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#090d16] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isQuoteLoading ? 'animate-spin text-emerald-400' : ''}`} />
            Sync
          </button>

          <button
            type="button"
            onClick={() => onToggleWatchlist(quote)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              isInWatchlist
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isInWatchlist ? 'fill-emerald-400' : ''}`} />
            {isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
          </button>
        </div>
      </div>

      {/* Price Headline */}
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-3xl font-bold tabular-nums text-white sm:text-4xl">
              {!isIndex && quote.currency === 'USD' ? '$' : ''}
              {quote.lastFormatted}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-sm font-semibold tabular-nums ${
                isUp
                  ? 'bg-emerald-500/12 text-emerald-400'
                  : isDown
                    ? 'bg-rose-500/12 text-rose-400'
                    : 'bg-slate-800 text-slate-300'
              }`}
            >
              {isUp && <ArrowUpRight className="h-4 w-4" />}
              {isDown && <ArrowDownRight className="h-4 w-4" />}
              {quote.changeFormatted} ({quote.changePctFormatted})
            </span>
          </div>

          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span>
              Last trade: {quote.lastTimedate || quote.lastTimeIso || 'Timestamp unavailable'} ({quote.timeZone})
            </span>
          </p>
        </div>

        {/* Extended Hours Summary if available */}
        {quote.extendedQuote && (
          <div className="rounded-xl border border-slate-800 bg-[#090d16] px-3.5 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {quote.extendedQuote.type.replace(/_/g, ' ')} · {quote.extendedQuote.lastTimedate}
            </p>
            <div className="mt-0.5 flex items-baseline gap-2 font-mono text-sm tabular-nums">
              <span className="font-semibold text-slate-200">
                ${quote.extendedQuote.lastFormatted}
              </span>
              <span
                className={
                  (quote.extendedQuote.change ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }
              >
                {quote.extendedQuote.changeFormatted} ({quote.extendedQuote.changePctFormatted})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Chart Controls & Period Summary */}
      <div className="mt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-800 bg-[#090d16] p-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition cursor-pointer ${
                  timeframe === tf
                    ? 'bg-slate-800 text-emerald-400 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {periodReturn && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">{timeframe} Return:</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  periodReturn.pct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {periodReturn.diff >= 0 ? '+' : ''}
                {periodReturn.diff.toFixed(2)} ({periodReturn.pct >= 0 ? '+' : ''}
                {periodReturn.pct.toFixed(2)}%)
              </span>
            </div>
          )}
        </div>

        {chartError ? (
          <ErrorState
            compact
            title={`Chart unavailable for ${quote.symbol} (${timeframe})`}
            message={chartError}
            onRetry={onRetryChart}
          />
        ) : isChartLoading ? (
          <ChartSkeleton />
        ) : (
          <PriceChart
            points={chartSeries?.points ?? []}
            timeframe={timeframe}
            previousClose={quote.previousClose}
            currency={quote.currency}
          />
        )}
      </div>

      {/* Company & Key Financial Metrics */}
      {metrics.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            {isIndex ? 'Index Session Statistics' : 'Key Statistics & Fundamentals'}
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-slate-800/80 bg-[#090d16] px-3.5 py-2.5"
              >
                <p className="text-[11px] text-slate-500">{m.label}</p>
                <p className="mt-0.5 truncate font-mono text-sm font-semibold tabular-nums text-slate-100">
                  {m.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Source & Transparency Disclosure */}
      <footer className="mt-6 rounded-xl border border-slate-800/70 bg-[#090d16]/80 p-3.5 text-xs text-slate-400">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>
              Feed: <strong className="font-medium text-slate-300">{quote.source}</strong> ·{' '}
              {quote.provider}
            </span>
          </div>
          {chartSeries && (
            <span className="text-[11px] text-slate-500">
              Chart: {chartSeries.dataGranularity} ({chartSeries.points.length} points)
            </span>
          )}
        </div>
        <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-3 w-3 shrink-0" />
          <span>
            Quotes are fetched directly from CNBC&apos;s public CORS-enabled webservice without API keys.
            Quotes marked &ldquo;Delayed&rdquo; or fetched outside market hours reflect the latest exchange
            or provider cache snapshot rather than tick-by-tick streaming.
          </span>
        </p>
      </footer>
    </section>
  );
}
