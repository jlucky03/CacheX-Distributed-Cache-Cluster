import { useOutletContext } from "react-router-dom";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { ChartSkeleton } from "../components/LoadingSkeletons";

export default function MetricsPage() {
  const { stats = {}, history = [], loading } = useOutletContext();

  const nodeUtilization = Object.entries(stats).map(([node, data]) => ({
    node,
    keys: data.keys || 0,
    requests: data.requests || 0,
  }));

  const requestHistory = history || [];
  const hasHistory = requestHistory.length >= 2;
  const latestPoint = requestHistory[requestHistory.length - 1] || {};
  const totalRequests = latestPoint.totalRequests || 0;
  const latestHitRate = latestPoint.hitRate || 0;
  const latestRequestsPerSec = latestPoint.requestsPerSec || 0;

  // SDE-1 Smooth UX: Render full layout skeleton frame if data is actively initializing
  if (loading && requestHistory.length === 0) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 bg-slate-950 min-h-screen">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-slate-950 text-slate-100 min-h-screen">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Cluster Metrics</h1>
        <p className="text-sm text-slate-400 mt-1">Per-node metrics, trends, and hot keys for the cluster.</p>
      </div>

      {/* Metric Cards Grid Layout */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 transition-all hover:border-slate-700/80">
          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">Requests / sec</span>
          <h2 className="text-3xl font-bold font-mono text-white mt-2">{hasHistory ? `${latestRequestsPerSec}` : "—"}</h2>
          <p className="text-xs text-slate-500 mt-1">Current throughput based on recent poll data.</p>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 transition-all hover:border-slate-700/80">
          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">Hit Rate</span>
          <h2 className="text-3xl font-bold font-mono text-emerald-400 mt-2">{hasHistory ? `${latestHitRate}%` : "—"}</h2>
          <p className="text-xs text-slate-500 mt-1">Latest cache hit rate across the cluster.</p>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 transition-all hover:border-slate-700/80">
          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">Total Requests</span>
          <h2 className="text-3xl font-bold font-mono text-blue-400 mt-2">{hasHistory ? `${totalRequests}` : "—"}</h2>
          <p className="text-xs text-slate-500 mt-1">Accumulated requests at the most recent sample.</p>
        </div>
      </section>

      {/* Historical Trend Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Card 1: Requests/sec Trend Line Chart */}
        <section className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <h2 className="text-lg font-semibold text-white">Requests/sec Trend</h2>
            <div className="flex items-center gap-2">
              <span className="bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded text-[10px] font-mono text-blue-400 font-bold uppercase tracking-wider">
                Throughput
              </span>
            </div>
          </div>
          
          {hasHistory ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={requestHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "#020617",
                      border: "1px solid #334155",
                      color: "#f8fafc",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#94a3b8", fontFamily: 'monospace' }}
                    wrapperStyle={{ zIndex: 1000 }}
                  />
                  <Line type="monotone" dataKey="requestsPerSec" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex justify-center items-center h-64 border border-dashed border-slate-800 rounded-xl text-slate-500 text-sm font-mono bg-slate-950/20">
              Collecting metrics telemetry...
            </div>
          )}
        </section>

        {/* Card 2: Hit Rate Trend Line Chart */}
        <section className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <h2 className="text-lg font-semibold text-white">Hit Rate Trend</h2>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
                Hit Ratio
              </span>
            </div>
          </div>

          {hasHistory ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={requestHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      background: "#020617",
                      border: "1px solid #334155",
                      color: "#f8fafc",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#94a3b8", fontFamily: 'monospace' }}
                    wrapperStyle={{ zIndex: 1000 }}
                  />
                  <Line type="monotone" dataKey="hitRate" stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex justify-center items-center h-64 border border-dashed border-slate-800 rounded-xl text-slate-500 text-sm font-mono bg-slate-950/20">
              Collecting metrics telemetry...
            </div>
          )}
        </section>
      </div>

      {/* Node Utilization Segment Bar Chart */}
      <section className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
          <div>
            <h2 className="text-lg font-semibold text-white">Node Utilization</h2>
            <p className="text-xs text-slate-500 mt-0.5">Verifies partitioning load balancing uniformity across storage instances.</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500"></span><span className="text-slate-400">Keys</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-400"></span><span className="text-slate-400">Requests</span></div>
          </div>
        </div>

        {nodeUtilization.length === 0 ? (
          <div className="flex justify-center items-center h-64 border border-dashed border-slate-800 rounded-xl text-slate-500 text-sm bg-slate-950/20">
            No active nodes detected. Ensure backend data nodes are initialized.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={nodeUtilization} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="node" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "#020617",
                    border: "1px solid #334155",
                    color: "#f8fafc",
                    borderRadius: "8px",
                  }}
                  labelStyle={{ color: "#94a3b8", fontFamily: 'monospace' }}
                  wrapperStyle={{ zIndex: 1000 }}
                  cursor={{ fill: '#1e293b', opacity: 0.3 }}
                />
                <Bar dataKey="keys" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="requests" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}