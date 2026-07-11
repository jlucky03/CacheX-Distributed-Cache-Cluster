import clsx from "clsx";

const EVENT_COLORS = {
  SET: "text-emerald-400",
  GET: "text-emerald-300",
  DEL: "text-amber-400",
  MISS: "text-slate-500",
  FAILOVER: "text-amber-300",
  NODE_DOWN: "text-red-400",
  NODE_UP: "text-emerald-400",
  NODE_ADDED: "text-cyan-400",
  NODE_REMOVED: "text-orange-400",
  CLEAR: "text-red-300",
  LOAD_TEST: "text-violet-400",
  REBALANCE_COMPLETED: "text-cyan-300",
};

function formatTimestamp(timestamp) {
  return new Date(timestamp || Date.now()).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export default function TerminalLog({ events = [], title = "Cluster Event Stream" }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-black shadow-2xl shadow-black/40">
      {/* Terminal window chrome */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-red-500/90" />
          <span className="h-3 w-3 rounded-full bg-amber-500/90" />
          <span className="h-3 w-3 rounded-full bg-emerald-500/90" />
        </div>
        <p className="font-mono text-[11px] text-slate-500">
          {title} — cachex-coordinator@prod
        </p>
        <p className="font-mono text-[10px] text-slate-600">
          {events.length} lines
        </p>
      </div>

      {/* Scrollable log body */}
      <div className="terminal-scanlines terminal-scroll relative max-h-96 overflow-y-auto bg-black p-4">
        {events.length === 0 ? (
          <p className="font-mono text-sm text-slate-600">
            <span className="text-emerald-500">$</span> awaiting cluster events...
            <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-emerald-500/70" />
          </p>
        ) : (
          <div className="space-y-1">
            {events.map((event, index) => (
              <div
                key={`${event.timestamp}-${event.type}-${index}`}
                className="group flex flex-wrap items-baseline gap-x-3 gap-y-0.5 font-mono text-[13px] leading-relaxed"
              >
                <span className="shrink-0 text-slate-600">
                  [{formatTimestamp(event.timestamp)}]
                </span>
                <span
                  className={clsx(
                    "shrink-0 uppercase",
                    EVENT_COLORS[event.type] || "text-slate-400"
                  )}
                >
                  {event.type}
                </span>
                <span className="text-slate-300 group-hover:text-slate-100">
                  {event.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Terminal status bar */}
      <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950 px-4 py-1.5 font-mono text-[10px] text-slate-600">
        <span>INSERT</span>
        <span>tail -f /var/log/cachex/events.log</span>
        <span className="text-emerald-600">LIVE</span>
      </div>
    </section>
  );
}
