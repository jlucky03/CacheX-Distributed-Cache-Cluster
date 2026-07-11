export function SummaryCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="h-3 w-24 rounded bg-slate-800" />
      <div className="mt-4 h-8 w-32 rounded bg-slate-800" />
      <div className="mt-4 h-2 w-full rounded bg-slate-800" />
    </div>
  );
}

export function SummaryCardsLoader() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <SummaryCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function NodeCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="h-4 w-20 rounded bg-slate-800" />
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-10 rounded-md bg-slate-800" />
        ))}
      </div>
    </div>
  );
}

export function NodesGridLoader() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {[...Array(5)].map((_, i) => (
        <NodeCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <div className="mb-4 h-4 w-36 rounded bg-slate-800" />
      <div className="h-64 rounded-lg bg-slate-800" />
    </div>
  );
}

export function OperationCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <div className="h-4 w-28 rounded bg-slate-800" />
      <div className="mt-4 h-10 rounded bg-slate-800" />
      <div className="mt-2 h-10 rounded bg-slate-800" />
    </div>
  );
}

export function EventTimelineSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-slate-800 bg-black">
      <div className="h-10 border-b border-slate-800 bg-slate-900" />
      <div className="space-y-2 p-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-4 rounded bg-slate-900" />
        ))}
      </div>
    </div>
  );
}
