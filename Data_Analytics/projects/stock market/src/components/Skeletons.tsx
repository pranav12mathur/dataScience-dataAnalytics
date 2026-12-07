export function IndexStripSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-xl border border-slate-800/80 bg-[#0d131f] p-4"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-24 rounded bg-slate-800" />
            <div className="h-4 w-14 rounded bg-slate-800" />
          </div>
          <div className="mt-3 h-7 w-28 rounded bg-slate-800" />
          <div className="mt-2 h-3.5 w-20 rounded bg-slate-800/80" />
        </div>
      ))}
    </div>
  );
}

export function StockGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-xl border border-slate-800/80 bg-[#0d131f] p-4"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="h-4 w-16 rounded bg-slate-800" />
              <div className="mt-1.5 h-3 w-28 rounded bg-slate-800/80" />
            </div>
            <div className="h-6 w-16 rounded-md bg-slate-800" />
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <div className="h-6 w-20 rounded bg-slate-800" />
            <div className="h-3.5 w-14 rounded bg-slate-800/80" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StockDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-5 rounded-2xl border border-slate-800/80 bg-[#0d131f] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded bg-slate-800" />
          <div className="h-4 w-64 rounded bg-slate-800/80" />
        </div>
        <div className="h-9 w-36 rounded-lg bg-slate-800" />
      </div>
      <div className="flex items-baseline gap-4">
        <div className="h-10 w-36 rounded bg-slate-800" />
        <div className="h-6 w-28 rounded bg-slate-800/80" />
      </div>
      <div className="h-72 w-full rounded-xl bg-slate-800/50" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="h-16 rounded-lg bg-slate-800/60" />
        ))}
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="flex h-[320px] w-full animate-pulse flex-col justify-between rounded-xl border border-slate-800/60 bg-[#090d16] p-4">
      <div className="flex justify-between">
        <div className="h-3 w-24 rounded bg-slate-800" />
        <div className="h-3 w-16 rounded bg-slate-800" />
      </div>
      <div className="my-auto h-40 w-full rounded-lg bg-slate-800/40" />
      <div className="flex justify-between">
        <div className="h-3 w-12 rounded bg-slate-800" />
        <div className="h-3 w-12 rounded bg-slate-800" />
        <div className="h-3 w-12 rounded bg-slate-800" />
        <div className="h-3 w-12 rounded bg-slate-800" />
      </div>
    </div>
  );
}
