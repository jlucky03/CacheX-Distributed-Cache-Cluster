import clsx from "clsx";
import { Server, Power, RotateCcw } from "lucide-react";

const CLUSTER_NODES = [
  { name: "Node1", port: 5001, role: "Primary" },
  { name: "Node2", port: 5002, role: "Replica" },
  { name: "Node3", port: 5003, role: "Primary" },
  { name: "Node4", port: 5004, role: "Replica" },
  { name: "Node5", port: 5005, role: "Primary" },
];

export default function NodeStatusSection({
  nodes,
  stats,
  onKillNode,
  onRecoverNode,
}) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Node Topology Map
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-100">
            C++ Storage Core Ring
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Consistent-hash ring members with live replication roles
          </p>
        </div>

        <div className="flex gap-3 font-mono text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
            online
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
            offline
          </span>
        </div>
      </div>

      {/* Symmetric ring-style grid: 3 nodes top row, 2 nodes bottom row */}
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {CLUSTER_NODES.slice(0, 3).map((nodeDef) => renderNodeCard(nodeDef))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:px-16">
          {CLUSTER_NODES.slice(3).map((nodeDef) => renderNodeCard(nodeDef))}
        </div>
      </div>
    </section>
  );

  function renderNodeCard(nodeDef) {
    const status = nodes[nodeDef.name];
    const isJoined = status !== undefined;
    const isUp = status === "UP";
    const nodeStats = stats[nodeDef.name] || {};

    return (
      <div
        key={nodeDef.name}
        className={clsx(
          "relative rounded-xl border bg-slate-950/80 p-4 transition-all duration-300",
          isUp
            ? "border-emerald-500/30 shadow-[0_0_24px_rgba(16,185,129,0.12)]"
            : isJoined
              ? "border-red-500/30 shadow-[0_0_24px_rgba(239,68,68,0.1)]"
              : "border-slate-800 opacity-70"
        )}
      >
              {/* Glow accent */}
              <div
                className={clsx(
                  "pointer-events-none absolute inset-0 rounded-xl opacity-30",
                  isUp
                    ? "bg-gradient-to-br from-emerald-500/10 to-transparent"
                    : isJoined
                      ? "bg-gradient-to-br from-red-500/10 to-transparent"
                      : "bg-gradient-to-br from-slate-700/10 to-transparent"
                )}
              />

              <div className="relative">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Server
                      size={18}
                      className={clsx(
                        isUp
                          ? "text-emerald-400"
                          : isJoined
                            ? "text-red-400"
                            : "text-slate-600"
                      )}
                    />
                    <div>
                      <h3 className="font-mono text-sm font-semibold text-slate-100">
                        {nodeDef.name}
                      </h3>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">
                        {nodeDef.role}
                      </p>
                    </div>
                  </div>

                  <span
                    className={clsx(
                      "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
                      isUp
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                        : isJoined
                          ? "border-red-500/40 bg-red-500/10 text-red-400"
                          : "border-slate-700 bg-slate-900 text-slate-500"
                    )}
                  >
                    {isUp ? "online" : isJoined ? "down" : "standby"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1.5">
                    <span className="text-slate-500">port</span>
                    <p className="text-slate-200">{nodeDef.port}</p>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1.5">
                    <span className="text-slate-500">keys</span>
                    <p className="text-slate-200">{nodeStats.keys ?? 0}</p>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1.5">
                    <span className="text-slate-500">req/s</span>
                    <p className="text-slate-200">{nodeStats.requests ?? 0}</p>
                  </div>
                  <div className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-1.5">
                    <span className="text-slate-500">hit%</span>
                    <p className="text-slate-200">{nodeStats.hitRate ?? 0}</p>
                  </div>
                </div>

                {isJoined && (
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onKillNode(nodeDef.name)}
                      disabled={!isUp}
                      className="flex flex-1 items-center justify-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 font-mono text-[11px] text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Power size={12} />
                      kill
                    </button>
                    <button
                      type="button"
                      onClick={() => onRecoverNode(nodeDef.name)}
                      disabled={isUp}
                      className="flex flex-1 items-center justify-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1.5 font-mono text-[11px] text-emerald-400 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <RotateCcw size={12} />
                      recover
                    </button>
                  </div>
                )}
              </div>
      </div>
    );
  }
}
