# StockPulse

A clean, frontend-only, **no-API-key** stock market dashboard built with **React, Vite, TypeScript, Tailwind CSS, Recharts, and Lucide React**.

- **Zero API keys** — No registration, secrets, or environment variables required.
- **Zero backend / database** — 100% browser-side SPA with `localStorage` persistence for your watchlist and UI preferences.
- **Zero authentication** — Opens directly into the market terminal.
- **Ready for Vercel** — Includes `vercel.json` for direct static deployment.

## Features

- **Market Overview**: Major US indices (`.SPX`, `.IXIC`, `.DJI`, `.RUT`), popular US equities with sector filtering & sorting, and Top Gainers / Top Losers among tracked market leaders.
- **Symbol & Company Search**: Live search by ticker or company name with keyboard support, empty states, and retry handling.
- **Stock Details & Fundamentals**: Current/latest price, daily change, extended-hours quote (when active), exchange/source metadata, real-time vs. delayed quote badges, and key financial metrics (Open, High, Low, 52W Range, Market Cap, P/E, EPS, Revenue, ROE, Margins, Volume).
- **Interactive Recharts Charts**: Responsive area charts across `1D`, `1W`, `1M`, `3M`, `6M`, `1Y`, and `5Y` timeframes with OHLCV hover tooltips and previous-close reference lines.
- **Persistent Watchlist**: Add/remove any stock or index; saved automatically in browser `localStorage`.

## Public Data Source & Transparency

StockPulse fetches market data directly from the browser using CNBC's publicly accessible, CORS-enabled (`Access-Control-Allow-Origin: *`) webservice endpoints:

1. **Quotes & Fundamentals**: `https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol`
2. **Historical & Intraday OHLCV Charts**: `https://ts-api.cnbc.com/harmony/app/charts/{1D|5D|1M|5Y}.json`
3. **Symbol & Company Search**: `https://symlookup.cnbc.com/symlookup.do`

### Limitations
- Some symbols (such as `.RUT` or international listings) are delayed quotes and are explicitly labeled **Delayed** in the UI.
- Quotes update via HTTP polling (manual refresh or optional 30-second auto-refresh) rather than tick-by-tick WebSocket streaming.
- Top Gainers and Top Losers are ranked from the tracked US large-cap universe rather than the entire exchange.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Keep the default **Vite** preset (`npm run build`, output directory `dist`) — no environment variables needed.
4. Click **Deploy**.
