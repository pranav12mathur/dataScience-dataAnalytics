import {
  ChartPoint,
  ChartSeries,
  ChartTimeframe,
  ExtendedMarketQuote,
  MarketApiError,
  SearchResultItem,
  StockQuote,
} from '../types/market';

const QUOTE_BASE = 'https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol';
const CHART_BASE = 'https://ts-api.cnbc.com/harmony/app/charts';
const SEARCH_BASE = 'https://symlookup.cnbc.com/symlookup.do';

const REQUEST_TIMEOUT_MS = 12_000;

interface RawQuoteItem {
  symbol?: string;
  code?: number | string;
  name?: string;
  shortName?: string;
  type?: string;
  subType?: string;
  exchange?: string;
  currencyCode?: string;
  last?: string;
  change?: string;
  change_pct?: string;
  changetype?: string;
  open?: string;
  high?: string;
  low?: string;
  previous_day_closing?: string;
  volume?: string;
  volume_alt?: string;
  mktcapView?: string;
  pe?: string;
  fpe?: string;
  eps?: string;
  dividendyield?: string;
  dividend?: string;
  beta?: string;
  yrhiprice?: string;
  yrhidate?: string;
  yrloprice?: string;
  yrlodate?: string;
  revenuettm?: string;
  ROETTM?: string;
  NETPROFTTM?: string;
  GROSMGNTTM?: string;
  sharesout?: string;
  tendayavgvol?: string;
  curmktstatus?: string;
  realTime?: string;
  source?: string;
  provider?: string;
  last_timedate?: string;
  last_time?: string;
  timeZone?: string;
  EventData?: {
    next_earnings_date?: string;
  };
  ExtendedMktQuote?: {
    type?: string;
    last?: string;
    change?: string;
    change_pct?: string;
    last_timedate?: string;
    last_time?: string;
    volume_alt?: string;
    source?: string;
  };
}

interface RawPriceBar {
  open?: string | number;
  high?: string | number;
  low?: string | number;
  close?: string | number;
  volume?: number | string;
  tradeTime?: string;
  tradeTimeinMills?: number;
}

interface RawSearchItem {
  symbolName?: string;
  companyName?: string;
  exchangeName?: string;
  issueType?: string;
  countryCode?: string;
}

function parseNumber(val?: string | number | null): number | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = val.replace(/[$,%\s,]/g, '').trim();
  if (!cleaned || cleaned === '--' || cleaned === 'N/A') return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function cleanText(val?: string | null): string {
  if (!val || val === '--' || val === 'N/A') return '';
  return val.trim();
}

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });

    if (response.status === 429) {
      throw new MarketApiError(
        'Public market feed rate limit reached. Please wait a moment and retry.',
        'RATE_LIMIT',
        429,
      );
    }

    if (response.status === 404) {
      throw new MarketApiError('Requested market symbol or chart was not found.', 'NOT_FOUND', 404);
    }

    if (!response.ok) {
      throw new MarketApiError(
        `Market data feed returned HTTP ${response.status}.`,
        'NETWORK',
        response.status,
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new MarketApiError('Received an unexpected response format from the market feed.', 'PARSE');
    }
  } catch (error) {
    if (error instanceof MarketApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new MarketApiError('Market data request timed out. Check your connection and retry.', 'TIMEOUT');
    }
    throw new MarketApiError(
      'Unable to reach the public market data feed. Check your network connection or try again.',
      'NETWORK',
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

function mapExtendedQuote(raw?: RawQuoteItem['ExtendedMktQuote']): ExtendedMarketQuote | null {
  if (!raw || !raw.last) return null;
  return {
    type: cleanText(raw.type) || 'EXTENDED',
    last: parseNumber(raw.last),
    lastFormatted: cleanText(raw.last),
    change: parseNumber(raw.change),
    changeFormatted: cleanText(raw.change),
    changePct: parseNumber(raw.change_pct),
    changePctFormatted: cleanText(raw.change_pct),
    lastTimedate: cleanText(raw.last_timedate),
    lastTimeIso: cleanText(raw.last_time),
    volumeAlt: cleanText(raw.volume_alt),
    source: cleanText(raw.source),
  };
}

function mapRawQuote(raw: RawQuoteItem): StockQuote | null {
  if (!raw.symbol || Number(raw.code) !== 0) return null;

  const changePct = parseNumber(raw.change_pct);
  const change = parseNumber(raw.change);
  let direction: 'UP' | 'DOWN' | 'FLAT' = 'FLAT';
  if (raw.changetype === 'UP' || (change !== null && change > 0)) direction = 'UP';
  else if (raw.changetype === 'DOWN' || (change !== null && change < 0)) direction = 'DOWN';

  return {
    symbol: raw.symbol,
    name: cleanText(raw.name) || raw.symbol,
    shortName: cleanText(raw.shortName) || raw.symbol,
    type: cleanText(raw.type) || 'STOCK',
    subType: cleanText(raw.subType),
    exchange: cleanText(raw.exchange) || 'US',
    currency: cleanText(raw.currencyCode) || 'USD',
    last: parseNumber(raw.last),
    lastFormatted: cleanText(raw.last) || '—',
    change,
    changeFormatted: cleanText(raw.change) || '0.00',
    changePct,
    changePctFormatted: cleanText(raw.change_pct) || '0.00%',
    direction,
    open: parseNumber(raw.open),
    high: parseNumber(raw.high),
    low: parseNumber(raw.low),
    previousClose: parseNumber(raw.previous_day_closing),
    volume: cleanText(raw.volume),
    volumeAlt: cleanText(raw.volume_alt),
    marketCap: cleanText(raw.mktcapView),
    pe: cleanText(raw.pe),
    forwardPe: cleanText(raw.fpe),
    eps: cleanText(raw.eps),
    dividendYield: cleanText(raw.dividendyield),
    dividend: cleanText(raw.dividend),
    beta: cleanText(raw.beta),
    yearHigh: parseNumber(raw.yrhiprice),
    yearHighDate: cleanText(raw.yrhidate),
    yearLow: parseNumber(raw.yrloprice),
    yearLowDate: cleanText(raw.yrlodate),
    revenueTtm: cleanText(raw.revenuettm),
    roeTtm: cleanText(raw.ROETTM),
    netProfitMarginTtm: cleanText(raw.NETPROFTTM),
    grossMarginTtm: cleanText(raw.GROSMGNTTM),
    sharesOut: cleanText(raw.sharesout),
    tenDayAvgVol: cleanText(raw.tendayavgvol),
    nextEarningsDate: cleanText(raw.EventData?.next_earnings_date),
    marketStatus: cleanText(raw.curmktstatus) || 'UNKNOWN',
    isRealTime: raw.realTime === 'true',
    source: cleanText(raw.source) || 'CNBC Public Quote Feed',
    provider: cleanText(raw.provider) || 'CNBC',
    lastTimedate: cleanText(raw.last_timedate),
    lastTimeIso: cleanText(raw.last_time),
    timeZone: cleanText(raw.timeZone) || 'EST',
    extendedQuote: mapExtendedQuote(raw.ExtendedMktQuote),
  };
}

export async function fetchBatchQuotes(symbols: string[]): Promise<StockQuote[]> {
  const unique = Array.from(new Set(symbols.map((s) => s.trim()).filter(Boolean)));
  if (unique.length === 0) return [];

  // CNBC batch endpoint accepts pipe-delimited symbols; chunk conservatively at 30
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += 30) {
    chunks.push(unique.slice(i, i + 30));
  }

  const results = await Promise.all(
    chunks.map(async (chunk) => {
      const joined = chunk.join('|');
      const url =
        `${QUOTE_BASE}?symbols=${encodeURIComponent(joined)}` +
        `&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1`;
      const payload = await fetchJson<{
        FormattedQuoteResult?: { FormattedQuote?: RawQuoteItem[] | RawQuoteItem };
      }>(url);

      const rawQuotes = payload?.FormattedQuoteResult?.FormattedQuote;
      const list = Array.isArray(rawQuotes) ? rawQuotes : rawQuotes ? [rawQuotes] : [];
      return list.map(mapRawQuote).filter((q): q is StockQuote => q !== null);
    }),
  );

  return results.flat();
}

export async function fetchSingleQuote(symbol: string): Promise<StockQuote> {
  const quotes = await fetchBatchQuotes([symbol]);
  if (quotes.length === 0) {
    throw new MarketApiError(`No quote data returned for "${symbol}".`, 'NOT_FOUND');
  }
  return quotes[0];
}

function parseTradeTimeMs(bar: RawPriceBar): number | null {
  if (typeof bar.tradeTimeinMills === 'number' && Number.isFinite(bar.tradeTimeinMills)) {
    return bar.tradeTimeinMills;
  }
  const t = bar.tradeTime;
  if (!t || t.length < 8) return null;
  const year = Number(t.slice(0, 4));
  const month = Number(t.slice(4, 6)) - 1;
  const day = Number(t.slice(6, 8));
  const hour = t.length >= 10 ? Number(t.slice(8, 10)) : 0;
  const min = t.length >= 12 ? Number(t.slice(10, 12)) : 0;
  const sec = t.length >= 14 ? Number(t.slice(12, 14)) : 0;
  const ms = Date.UTC(year, month, day, hour + 5, min, sec);
  return Number.isFinite(ms) ? ms : null;
}

function formatChartLabel(timestamp: number, timeframe: ChartTimeframe): { label: string; fullDate: string } {
  const d = new Date(timestamp);
  if (timeframe === '1D') {
    return {
      label: d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'America/New_York',
      }),
      fullDate: d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'America/New_York',
      }) + ' ET',
    };
  }
  if (timeframe === '1W') {
    return {
      label: d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'America/New_York',
      }),
      fullDate: d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'America/New_York',
      }) + ' ET',
    };
  }
  if (timeframe === '5Y') {
    return {
      label: d.toLocaleDateString('en-US', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      }),
      fullDate: d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }),
    };
  }
  return {
    label: d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }),
    fullDate: d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

function getCutoffTimestamp(latestTs: number, timeframe: ChartTimeframe): number | null {
  const latest = new Date(latestTs);
  switch (timeframe) {
    case '1M':
      latest.setMonth(latest.getMonth() - 1);
      return latest.getTime();
    case '3M':
      latest.setMonth(latest.getMonth() - 3);
      return latest.getTime();
    case '6M':
      latest.setMonth(latest.getMonth() - 6);
      return latest.getTime();
    case '1Y':
      latest.setFullYear(latest.getFullYear() - 1);
      return latest.getTime();
    case '5Y':
      latest.setFullYear(latest.getFullYear() - 5);
      return latest.getTime();
    default:
      return null;
  }
}

/**
 * Maps UI timeframes to verified CORS-enabled CNBC Harmony chart endpoints:
 * - 1D  -> 1D.json (1-minute intraday bars)
 * - 1W  -> 5D.json (5-day intraday bars)
 * - 1M/3M/6M/1Y -> 1M.json (returns ~250 daily bars = 1 full year, sliced cleanly by date)
 * - 5Y  -> 5Y.json (returns ~522 weekly bars = 10 years, sliced to 5 years)
 */
function resolveChartEndpoint(timeframe: ChartTimeframe): { file: string; granularity: string } {
  switch (timeframe) {
    case '1D':
      return { file: '1D', granularity: '1-minute intraday bars' };
    case '1W':
      return { file: '5D', granularity: 'Intraday 5-day bars' };
    case '1M':
    case '3M':
    case '6M':
    case '1Y':
      return { file: '1M', granularity: 'Daily OHLCV bars' };
    case '5Y':
      return { file: '5Y', granularity: 'Weekly OHLCV bars' };
  }
}

export async function fetchChartHistory(
  symbol: string,
  timeframe: ChartTimeframe,
): Promise<ChartSeries> {
  const { file, granularity } = resolveChartEndpoint(timeframe);
  const url = `${CHART_BASE}/${file}.json?symbol=${encodeURIComponent(symbol)}`;

  const payload = await fetchJson<{
    barData?: { priceBars?: RawPriceBar[] | null };
  }>(url);

  const rawBars = payload?.barData?.priceBars ?? [];
  if (!Array.isArray(rawBars) || rawBars.length === 0) {
    return {
      symbol,
      timeframe,
      points: [],
      fetchedAt: Date.now(),
      dataGranularity: granularity,
    };
  }

  const parsedBars: Array<{
    ts: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }> = [];

  for (const bar of rawBars) {
    const ts = parseTradeTimeMs(bar);
    const close = parseNumber(bar.close);
    if (ts === null || close === null) continue;
    const open = parseNumber(bar.open) ?? close;
    const high = parseNumber(bar.high) ?? close;
    const low = parseNumber(bar.low) ?? close;
    const volume = parseNumber(bar.volume) ?? 0;
    parsedBars.push({ ts, open, high, low, close, volume });
  }

  parsedBars.sort((a, b) => a.ts - b.ts);

  let filtered = parsedBars;
  if (parsedBars.length > 0) {
    const cutoff = getCutoffTimestamp(parsedBars[parsedBars.length - 1].ts, timeframe);
    if (cutoff !== null) {
      const sliced = parsedBars.filter((b) => b.ts >= cutoff);
      if (sliced.length > 0) {
        filtered = sliced;
      }
    }
  }

  const points: ChartPoint[] = filtered.map((b) => {
    const { label, fullDate } = formatChartLabel(b.ts, timeframe);
    return {
      timestamp: b.ts,
      label,
      fullDate,
      open: b.open,
      high: b.high,
      low: b.low,
      close: b.close,
      volume: b.volume,
    };
  });

  return {
    symbol,
    timeframe,
    points,
    fetchedAt: Date.now(),
    dataGranularity: granularity,
  };
}

export async function searchSymbols(query: string): Promise<SearchResultItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = `${SEARCH_BASE}?prefix=${encodeURIComponent(trimmed)}&partnerId=2`;
  const payload = await fetchJson<Array<RawSearchItem & { TotalMatchAvailable?: string }>>(url);

  if (!Array.isArray(payload)) return [];

  const items: SearchResultItem[] = [];
  for (const row of payload) {
    if (!row.symbolName || !row.companyName) continue;
    items.push({
      symbol: row.symbolName,
      name: row.companyName,
      exchange: row.exchangeName || '',
      issueType: row.issueType || 'STOCK',
      countryCode: row.countryCode || '',
    });
  }

  // Prioritize US equities/ETFs/indices for cleaner UX while preserving global results
  return items.sort((a, b) => {
    const aUs = a.countryCode === 'US' ? 0 : 1;
    const bUs = b.countryCode === 'US' ? 0 : 1;
    if (aUs !== bUs) return aUs - bUs;
    const aExact = a.symbol.toUpperCase() === trimmed.toUpperCase() ? 0 : 1;
    const bExact = b.symbol.toUpperCase() === trimmed.toUpperCase() ? 0 : 1;
    return aExact - bExact;
  });
}
