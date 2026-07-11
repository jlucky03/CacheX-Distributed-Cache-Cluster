import clsx from "clsx";

export default function SummaryCards({
  healthScore,
  activeNodes,
  totalNodes,
  overallHitRate,
  totalRequests,
  requestsPerSec,
  tcpConnected,
}) {
  const quorumHealthy = activeNodes >= 2;
  const hitBarColor =
    overallHitRate >= 80
      ? "bg-emerald-500"
      : overallHitRate >= 50
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Card 1 — System Health */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-black/20 backdrop-blur-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          System Health
        </p>

        <div className="mt-4 flex items-center gap-3">
          <span
            className={clsx(
              "quorum-dot inline-block h-3 w-3 shrink-0 rounded-full",
              quorumHealthy ? "bg-emerald-500" : "bg-red-500"
            )}
          />
          <div>
            <p className="text-lg font-semibold tracking-tight text-slate-100">
              {quorumHealthy ? "QUORUM OK" : "QUORUM DEGRADED"}
            </p>
            <p className="font-mono text-xs text-slate-400">W=2 / R=1</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-500">
          <span>Health score</span>
          <span className="font-mono text-slate-300">{healthScore}%</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
          <span>Active nodes</span>
          <span className="font-mono text-emerald-400">
            {activeNodes}/{totalNodes || 3}
          </span>
        </div>
      </div>

      {/* Card 2 — Cache Telemetry */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-black/20 backdrop-blur-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Cache Telemetry
        </p>

        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <p className="text-3xl font-semibold tracking-tight text-slate-100">
              {overallHitRate}%
            </p>
            <span className="text-xs text-slate-500">hit ratio</span>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className={clsx("h-full rounded-full transition-all duration-500", hitBarColor)}
              style={{ width: `${Math.min(overallHitRate, 100)}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Performance efficiency across primary + replica reads
          </p>
        </div>
      </div>

      {/* Card 3 — Cluster Operations */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-black/20 backdrop-blur-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Cluster Operations
        </p>

        <div className="mt-4">
          <p className="text-3xl font-semibold tracking-tight text-slate-100">
            {totalRequests.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">total processed commands</p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
          <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Δ {requestsPerSec} ops/s
          </span>
          <span
            className={clsx(
              "rounded-md border px-2 py-1 font-mono text-[10px] uppercase tracking-wider",
              requestsPerSec > 10
                ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                : "border-slate-700 bg-slate-950 text-slate-500"
            )}
          >
            {requestsPerSec > 10 ? "spike detected" : "steady state"}
          </span>
        </div>
      </div>

      {/* Card 4 — TCP Control Plane */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-black/20 backdrop-blur-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          TCP Control Plane
        </p>

        <div className="mt-4">
          <p
            className={clsx(
              "font-mono text-lg font-semibold tracking-tight",
              tcpConnected ? "text-emerald-400" : "text-amber-400"
            )}
          >
            {tcpConnected ? "STREAM ACTIVE" : "RECONNECTING"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            multiplexed coordinator socket channel
          </p>
        </div>

        <div className="mt-4 space-y-1 border-t border-slate-800 pt-3 font-mono text-[11px] text-slate-500">
          <div className="flex justify-between">
            <span>protocol</span>
            <span className="text-slate-400">TCP / newline-framed</span>
          </div>
          <div className="flex justify-between">
            <span>endpoint</span>
            <span className="text-slate-400">coordinator:7000</span>
          </div>
          <div className="flex justify-between">
            <span>queue</span>
            <span className={tcpConnected ? "text-emerald-400" : "text-amber-400"}>
              {tcpConnected ? "draining" : "backlogged"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
