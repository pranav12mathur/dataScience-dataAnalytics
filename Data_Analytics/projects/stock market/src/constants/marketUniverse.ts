export interface TrackedSymbolMeta {
  symbol: string;
  fallbackName: string;
  sector: string;
}

export const MAJOR_INDICES: TrackedSymbolMeta[] = [
  { symbol: '.SPX', fallbackName: 'S&P 500 Index', sector: 'US Broad Market' },
  { symbol: '.IXIC', fallbackName: 'NASDAQ Composite', sector: 'US Tech & Growth' },
  { symbol: '.DJI', fallbackName: 'Dow Jones Industrial Average', sector: 'US Blue Chip' },
  { symbol: '.RUT', fallbackName: 'Russell 2000 Index', sector: 'US Small Cap' },
];

export const POPULAR_STOCKS: TrackedSymbolMeta[] = [
  { symbol: 'AAPL', fallbackName: 'Apple Inc.', sector: 'Technology' },
  { symbol: 'MSFT', fallbackName: 'Microsoft Corporation', sector: 'Technology' },
  { symbol: 'NVDA', fallbackName: 'NVIDIA Corporation', sector: 'Semiconductors' },
  { symbol: 'AMZN', fallbackName: 'Amazon.com Inc', sector: 'Consumer & Cloud' },
  { symbol: 'GOOGL', fallbackName: 'Alphabet Class A', sector: 'Communication Services' },
  { symbol: 'META', fallbackName: 'Meta Platforms, Inc.', sector: 'Communication Services' },
  { symbol: 'TSLA', fallbackName: 'Tesla Inc', sector: 'Automotive & Energy' },
  { symbol: 'BRK.B', fallbackName: 'Berkshire Hathaway Inc', sector: 'Financials' },
  { symbol: 'JPM', fallbackName: 'JPMorgan Chase & Co', sector: 'Financials' },
  { symbol: 'V', fallbackName: 'Visa Inc.', sector: 'Financials' },
  { symbol: 'MA', fallbackName: 'Mastercard Incorporated', sector: 'Financials' },
  { symbol: 'UNH', fallbackName: 'UnitedHealth Group', sector: 'Healthcare' },
  { symbol: 'JNJ', fallbackName: 'Johnson & Johnson', sector: 'Healthcare' },
  { symbol: 'LLY', fallbackName: 'Eli Lilly and Company', sector: 'Healthcare' },
  { symbol: 'AMD', fallbackName: 'Advanced Micro Devices', sector: 'Semiconductors' },
  { symbol: 'AVGO', fallbackName: 'Broadcom Inc.', sector: 'Semiconductors' },
  { symbol: 'NFLX', fallbackName: 'Netflix, Inc.', sector: 'Communication Services' },
  { symbol: 'COST', fallbackName: 'Costco Wholesale Corp', sector: 'Consumer Staples' },
  { symbol: 'WMT', fallbackName: 'Walmart Inc.', sector: 'Consumer Staples' },
  { symbol: 'HD', fallbackName: 'The Home Depot, Inc.', sector: 'Consumer Discretionary' },
  { symbol: 'PG', fallbackName: 'Procter & Gamble Co', sector: 'Consumer Staples' },
  { symbol: 'CRM', fallbackName: 'Salesforce, Inc.', sector: 'Software' },
  { symbol: 'ADBE', fallbackName: 'Adobe Inc.', sector: 'Software' },
  { symbol: 'XOM', fallbackName: 'Exxon Mobil Corporation', sector: 'Energy' },
];

export const DEFAULT_WATCHLIST = [
  { symbol: 'AAPL', name: 'Apple Inc.', addedAt: 1700000000000 },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', addedAt: 1700000000001 },
  { symbol: 'MSFT', name: 'Microsoft Corporation', addedAt: 1700000000002 },
  { symbol: 'TSLA', name: 'Tesla Inc', addedAt: 1700000000003 },
];

export const SECTOR_BY_SYMBOL: Record<string, string> = Object.fromEntries(
  [...MAJOR_INDICES, ...POPULAR_STOCKS].map((item) => [item.symbol, item.sector]),
);
