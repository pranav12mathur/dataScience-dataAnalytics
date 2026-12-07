export type ChartTimeframe = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y';

export type MarketStatus = 'REG_MKT' | 'PRE_MKT' | 'POST_MKT' | 'CLOSED' | string;

export interface ExtendedMarketQuote {
  type: string;
  last: number | null;
  lastFormatted: string;
  change: number | null;
  changeFormatted: string;
  changePct: number | null;
  changePctFormatted: string;
  lastTimedate: string;
  lastTimeIso: string;
  volumeAlt: string;
  source: string;
}

export interface StockQuote {
  symbol: string;
  name: string;
  shortName: string;
  type: string; // 'STOCK' | 'INDEX' | 'ETF' | etc.
  subType: string;
  exchange: string;
  currency: string;
  last: number | null;
  lastFormatted: string;
  change: number | null;
  changeFormatted: string;
  changePct: number | null;
  changePctFormatted: string;
  direction: 'UP' | 'DOWN' | 'FLAT';
  open: number | null;
  high: number | null;
  low: number | null;
  previousClose: number | null;
  volume: string;
  volumeAlt: string;
  marketCap: string;
  pe: string;
  forwardPe: string;
  eps: string;
  dividendYield: string;
  dividend: string;
  beta: string;
  yearHigh: number | null;
  yearHighDate: string;
  yearLow: number | null;
  yearLowDate: string;
  revenueTtm: string;
  roeTtm: string;
  netProfitMarginTtm: string;
  grossMarginTtm: string;
  sharesOut: string;
  tenDayAvgVol: string;
  nextEarningsDate: string;
  marketStatus: MarketStatus;
  isRealTime: boolean;
  source: string;
  provider: string;
  lastTimedate: string;
  lastTimeIso: string;
  timeZone: string;
  extendedQuote: ExtendedMarketQuote | null;
}

export interface ChartPoint {
  timestamp: number;
  label: string;
  fullDate: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ChartSeries {
  symbol: string;
  timeframe: ChartTimeframe;
  points: ChartPoint[];
  fetchedAt: number;
  dataGranularity: string;
}

export interface SearchResultItem {
  symbol: string;
  name: string;
  exchange: string;
  issueType: string;
  countryCode: string;
}

export interface WatchlistEntry {
  symbol: string;
  name: string;
  addedAt: number;
}

export interface MarketOverviewData {
  indices: StockQuote[];
  stocks: StockQuote[];
  gainers: StockQuote[];
  losers: StockQuote[];
  lastUpdated: number;
}

export class MarketApiError extends Error {
  readonly code: 'NETWORK' | 'RATE_LIMIT' | 'NOT_FOUND' | 'TIMEOUT' | 'PARSE' | 'UNKNOWN';
  readonly status?: number;

  constructor(
    message: string,
    code: 'NETWORK' | 'RATE_LIMIT' | 'NOT_FOUND' | 'TIMEOUT' | 'PARSE' | 'UNKNOWN',
    status?: number,
  ) {
    super(message);
    this.name = 'MarketApiError';
    this.code = code;
    this.status = status;
  }
}
