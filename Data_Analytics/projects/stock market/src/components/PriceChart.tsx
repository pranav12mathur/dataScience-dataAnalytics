import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartPoint, ChartTimeframe } from '../types/market';

interface PriceChartProps {
  points: ChartPoint[];
  timeframe: ChartTimeframe;
  previousClose: number | null;
  currency?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
  baseline: number;
  currency: string;
}

function formatCurrency(val: number, currency = 'USD'): string {
  if (currency === 'USD') {
    return val.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return `${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

function CustomChartTooltip({ active, payload, baseline, currency }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const diff = pt.close - baseline;
  const diffPct = baseline !== 0 ? (diff / baseline) * 100 : 0;
  const isUp = diff >= 0;

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0b101b]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
      <p className="text-[11px] font-medium text-slate-400">{pt.fullDate}</p>
      <div className="mt-1 flex items-baseline gap-2.5">
        <span className="font-mono text-base font-bold tabular-nums text-white">
          {currency === 'USD' ? '$' : ''}
          {formatCurrency(pt.close, currency)}
        </span>
        <span
          className={`font-mono text-xs font-medium tabular-nums ${
            isUp ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {isUp ? '+' : ''}
          {diff.toFixed(2)} ({isUp ? '+' : ''}
          {diffPct.toFixed(2)}%)
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1 border-t border-slate-800 pt-1.5 font-mono text-[11px] tabular-nums text-slate-400">
        <span>O: {pt.open.toFixed(2)}</span>
        <span>H: {pt.high.toFixed(2)}</span>
        <span>L: {pt.low.toFixed(2)}</span>
      </div>
      {pt.volume > 0 && (
        <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
          Vol: {pt.volume.toLocaleString()}
        </p>
      )}
    </div>
  );
}

export function PriceChart({
  points,
  timeframe,
  previousClose,
  currency = 'USD',
}: PriceChartProps) {
  if (points.length === 0) {
    return (
      <div className="flex h-[320px] items-center justify-center rounded-xl border border-slate-800/80 bg-[#090d16] p-6 text-center">
        <div>
          <p className="text-sm font-medium text-slate-300">
            No historical bars available for {timeframe}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            The public feed returned no price history for this symbol and timeframe.
          </p>
        </div>
      </div>
    );
  }

  const firstClose = points[0].close;
  const lastClose = points[points.length - 1].close;
  const baseline = timeframe === '1D' && previousClose !== null ? previousClose : firstClose;
  const isPositive = lastClose >= baseline;

  const strokeColor = isPositive ? '#10b981' : '#f43f5e';
  const gradientId = `stockpulse-area-${isPositive ? 'up' : 'down'}`;

  const prices = points.map((p) => p.close);
  if (timeframe === '1D' && previousClose !== null) {
    prices.push(previousClose);
  }
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const padding = (maxPrice - minPrice) * 0.08 || maxPrice * 0.01 || 1;

  return (
    <div className="h-[320px] w-full rounded-xl border border-slate-800/70 bg-[#090d16] p-2 sm:p-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={strokeColor} stopOpacity={0.3} />
              <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" strokeOpacity={0.45} vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#64748b"
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={36}
          />
          <YAxis
            domain={[minPrice - padding, maxPrice + padding]}
            stroke="#64748b"
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={68}
            orientation="right"
            tickFormatter={(v: number) =>
              v >= 1000
                ? v.toLocaleString('en-US', { maximumFractionDigits: 0 })
                : v.toFixed(2)
            }
          />
          <Tooltip
            content={<CustomChartTooltip baseline={baseline} currency={currency} />}
            cursor={{ stroke: '#475569', strokeDasharray: '4 4' }}
          />
          {timeframe === '1D' && previousClose !== null && (
            <ReferenceLine
              y={previousClose}
              stroke="#64748b"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
            />
          )}
          <Area
            type="monotone"
            dataKey="close"
            stroke={strokeColor}
            strokeWidth={2}
            fillOpacity={1}
            fill={`url(#${gradientId})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
