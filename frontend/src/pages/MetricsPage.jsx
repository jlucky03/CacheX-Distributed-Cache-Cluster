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
      <div className="chart-grid">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
    );
  }

  return (
    <div>
      <section id="metrics">
        <h1>Cluster Metrics</h1>
        <p>Per-node metrics, trends, and hot keys for the cluster.</p>
      </section>

      <section className="metric-cards-grid">
        <div className="metric-card animated-card">
          <span>Requests/sec</span>
          <h2>{hasHistory ? `${latestRequestsPerSec}` : "—"}</h2>
          <p>Current throughput based on recent poll data.</p>
        </div>

        <div className="metric-card animated-card">
          <span>Hit Rate</span>
          <h2>{hasHistory ? `${latestHitRate}%` : "—"}</h2>
          <p>Latest cache hit rate across the cluster.</p>
        </div>

        <div className="metric-card animated-card">
          <span>Total Requests</span>
          <h2>{hasHistory ? `${totalRequests}` : "—"}</h2>
          <p>Accumulated requests at the most recent sample.</p>
        </div>
      </section>

      <div className="chart-grid">
        <section className="chart-card">
          <div className="chart-card-header">
            <h2>Requests/sec Trend</h2>
            <div className="legend-row">
              <span className="legend-badge line-badge">Requests/sec</span>
            </div>
          </div>
          {hasHistory ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={requestHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                <XAxis dataKey="time" stroke="#94a3b8" tick={{ fill: "#94a3b8" }} />
                <YAxis stroke="#94a3b8" tick={{ fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    background: "#0f172a",
                    border: "1px solid #334155",
                    color: "#e5e7eb",
                    borderRadius: "10px",
                  }}
                  labelStyle={{ color: "#e5e7eb" }}
                  wrapperStyle={{ zIndex: 1000 }}
                />
                <Line type="monotone" dataKey="requestsPerSec" stroke="#60a5fa" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-placeholder">Collecting metrics...</div>
          )}
        </section>

        <section className="chart-card">
          <div className="chart-card-header">
            <h2>Hit Rate Trend</h2>
            <div className="legend-row">
              <span className="legend-badge line-badge green">Hit Rate</span>
            </div>
          </div>
          {hasHistory ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={requestHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                <XAxis dataKey="time" stroke="#94a3b8" tick={{ fill: "#94a3b8" }} />
                <YAxis stroke="#94a3b8" tick={{ fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    background: "#0f172a",
                    border: "1px solid #334155",
                    color: "#e5e7eb",
                    borderRadius: "10px",
                  }}
                  labelStyle={{ color: "#e5e7eb" }}
                  wrapperStyle={{ zIndex: 1000 }}
                />
                <Line type="monotone" dataKey="hitRate" stroke="#34d399" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-placeholder">Collecting metrics...</div>
          )}
        </section>
      </div>

      <section className="chart-card">
        <div className="chart-card-header">
          <h2>Node Utilization</h2>
          <div className="legend-row">
            <span className="legend-badge">Keys</span>
            <span className="legend-badge">Requests</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={nodeUtilization} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
            <XAxis dataKey="node" stroke="#94a3b8" tick={{ fill: "#94a3b8" }} />
            <YAxis stroke="#94a3b8" tick={{ fill: "#94a3b8" }} />
            <Tooltip
              contentStyle={{
                background: "#0f172a",
                border: "1px solid #334155",
                color: "#e5e7eb",
                borderRadius: "10px",
              }}
              labelStyle={{ color: "#e5e7eb" }}
              wrapperStyle={{ zIndex: 1000 }}
            />
            <Bar dataKey="keys" fill="#60a5fa" radius={[8, 8, 0, 0]} />
            <Bar dataKey="requests" fill="#38bdf8" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </section>

    </div>
  );
}