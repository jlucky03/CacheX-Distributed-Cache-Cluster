import { useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import SummaryCards from "../components/SummaryCards";
import NodeStatusSection from "../components/NodeStatusSection";
import TerminalLog from "../components/TerminalLog";
import { killClusterNode, recoverClusterNode } from "../services/api";
import { calculateClusterMetrics } from "../utils/metrics";

export default function OverviewPage() {
  const {
    nodes,
    stats,
    events,
    history,
    loading,
    fetchData,
    addLocalEvent,
  } = useOutletContext();

  const {
    totalRequests,
    overallHitRate,
    healthScore,
    totalNodes,
    activeNodes,
  } = calculateClusterMetrics(nodes, stats);

  const latestHistory = history[history.length - 1];
  const requestsPerSec = latestHistory?.requestsPerSec ?? 0;
  const tcpConnected = activeNodes >= 2 && !loading;

  const killNode = async (node) => {
    try {
      await killClusterNode(node);
      addLocalEvent("NODE_DOWN", `${node} marked DOWN`);
      toast.success(`${node} killed successfully`);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error(`Failed to kill ${node}`);
    }
  };

  const recoverNode = async (node) => {
    try {
      await recoverClusterNode(node);
      addLocalEvent("NODE_UP", `${node} recovered`);
      toast.success(`${node} recovered successfully`);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error(`Failed to recover ${node}`);
    }
  };

  return (
    <div className="space-y-6 p-6 lg:p-8">
      {/* Page header */}
      <header className="border-b border-slate-800 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
          Distributed Systems Console
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-100 lg:text-3xl">
          CacheX Cluster Monitor
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-500">
          Real-time observability for consistent-hash routing, quorum replication,
          automatic failover, and WAL-backed recovery across the C++ storage core.
        </p>
      </header>

      {/* 4-column KPI grid */}
      <SummaryCards
        healthScore={healthScore}
        activeNodes={activeNodes}
        totalNodes={totalNodes}
        overallHitRate={overallHitRate}
        totalRequests={totalRequests}
        requestsPerSec={requestsPerSec}
        tcpConnected={tcpConnected}
      />

      {/* Node topology map */}
      <NodeStatusSection
        nodes={nodes}
        stats={stats}
        onKillNode={killNode}
        onRecoverNode={recoverNode}
      />

     {/* Bottom row: terminal log + cluster config */}
     <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {(() => {
            // Deduplicate incoming events by timestamp and message
            const uniqueEvents = (events || []).filter((event, index, self) =>
              index === self.findIndex((e) => 
                e.timestamp === event.timestamp && e.message === event.message
              )
            );

            return <TerminalLog events={uniqueEvents} logs={uniqueEvents} />;
          })()}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Cluster Configuration
          </p>
          <h3 className="mt-2 text-lg font-semibold text-slate-100">Protocol Spec</h3>

          <dl className="mt-4 space-y-3 font-mono text-sm">
            {[
              ["Replication Factor", "2"],
              ["Write Quorum", "W = 2"],
              ["Read Quorum", "R = 1"],
              ["Hash Ring", "Consistent (500 vnodes)"],
              ["Eviction", "LRU"],
              ["Persistence", "WAL + Replay"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between border-b border-slate-800/80 pb-2"
              >
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-slate-200">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-500">
            <span className="text-emerald-500">INFO</span> polling interval: 3000ms
            <br />
            <span className="text-slate-600">nodes:</span>{" "}
            <span className="text-emerald-400">{activeNodes} healthy</span>
            {" / "}
            <span className="text-red-400">{totalNodes - activeNodes} down</span>
          </div>
        </div>
      </div>
    </div>
  );
}
