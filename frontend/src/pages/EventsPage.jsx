import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import TerminalLog from "../components/TerminalLog";
import { getEventImpact } from "../utils/clusterUtils";

export default function EventsPage() {
  const { events = [], topKeys = [] } = useOutletContext();
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Safe mapping configuration if topKeys arrives structurally as an array or object dictionary split
  const hotKeysList = Array.isArray(topKeys)
    ? topKeys
    : topKeys && typeof topKeys === "object"
    ? Object.entries(topKeys).map(([key, hits]) => ({ key, hits }))
    : [];

  const sortedHotKeys = [...hotKeysList].sort((a, b) => b.hits - a.hits);

  return (
    <div className="space-y-6 p-6 bg-slate-950 text-slate-100 min-h-screen">
      {/* Page Header */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">
          Observability Plane
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-white mt-1">
          Live Cluster Events
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time auditing timeline of internal routing commands, consensus rebalancing events, and hot keys.
        </p>
      </div>

      {/* Responsive Two-Column Grid Shell */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 items-start">
        
        {/* Left Column: Full-Width Event Streaming Terminal Console */}
        <div className="xl:col-span-2">
          {(() => {
            // Deduplicate the array items safely inside an immediately-invoked function expression (IIFE)
            const uniqueEvents = (events || []).filter((event, index, self) =>
              index === self.findIndex((e) => 
                e.timestamp === event.timestamp && e.message === event.message
              )
            );

            return (
              <TerminalLog 
                events={uniqueEvents} 
                logs={uniqueEvents} 
                title="Live Event Timeline – cachex-coordinator@prod" 
                onSelectLog={(log) => setSelectedEvent(log)}
              />
            );
          })()}
        </div>

        {/* Right Column: Hot Key Analytics Panel */}
        <section className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400 block">
              Data Plane Analytics
            </span>
            <h2 className="text-lg font-semibold text-white mt-1">Top Hot Keys</h2>
          </div>

          {sortedHotKeys.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-slate-800 rounded-xl text-slate-500 text-xs font-mono bg-slate-950/20">
              Awaiting payload streams. Run load testing tasks to evaluate traffic saturation splits.
            </div>
          ) : (
            <div className="space-y-2">
              {sortedHotKeys.slice(0, 10).map((item, index) => (
                <div
                  key={item.key || index}
                  className="flex items-center justify-between rounded-lg border border-slate-800/60 bg-slate-950/60 px-3 py-2 font-mono text-sm transition-all hover:border-slate-700"
                >
                  <span className="text-slate-400 truncate max-w-[160px] md:max-w-xs">
                    #{index + 1}{" "}
                    <span className="text-slate-200">{item.key}</span>
                  </span>
                  <span className="bg-amber-950/30 border border-amber-900/50 text-amber-400 text-xs px-2.5 py-0.5 rounded-md font-bold shrink-0">
                    {item.hits} hits
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Interactive Detail Drawer Inspector Panel */}
      {selectedEvent && (
        <section className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 space-y-4 animate-fadeIn">
          <h3 className="text-lg font-semibold text-white border-b border-slate-800 pb-2">
            Detailed Event Telemetry Inspector
          </h3>
          <dl className="space-y-3 font-mono text-xs">
            <div className="flex flex-col sm:flex-row sm:justify-between border-b border-slate-800/40 pb-2 gap-1">
              <dt className="text-slate-500 font-sans">Operation Classification Type</dt>
              <dd className="text-blue-400 font-bold">{selectedEvent.type}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between border-b border-slate-800/40 pb-2 gap-1">
              <dt className="text-slate-500 font-sans">System Capture Timestamp</dt>
              <dd className="text-slate-300">
                {new Date(selectedEvent.timestamp || Date.now()).toLocaleTimeString()}
              </dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between border-b border-slate-800/40 pb-2 gap-1">
              <dt className="text-slate-500 font-sans">Raw Protocol Message String</dt>
              <dd className="text-slate-200 break-all max-w-xl">{selectedEvent.message}</dd>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-slate-500 font-sans">Calculated Cluster Impact Analysis</dt>
              <dd className="text-emerald-400 font-sans text-sm font-medium sm:text-right max-w-md">
                {getEventImpact(selectedEvent)}
              </dd>
            </div>
          </dl>
          <button
            type="button"
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium px-4 py-2 rounded-lg transition-colors text-xs"
            onClick={() => setSelectedEvent(null)}
          >
            Dismiss Inspector
          </button>
        </section>
      )}
    </div>
  );
}