import { Server, CheckCircle, AlertCircle } from "lucide-react";

export default function NodeStatusSection({
  nodes,
  stats,
  onKillNode,
  onRecoverNode,
}) {
  return (
    <section id="nodes">
      <h2>Node Status</h2>

      <div className="node-grid">
        {Object.entries(nodes).map(([node, status]) => {
          const nodeStats = stats[node] || {};
          const isUp = status === "UP";

          return (
            <div
              className={`node-card ${isUp ? "node-up" : "node-down"}`}
              key={node}
            >
              <div className="node-card-header">
                <div className="node-card-title">
                  <div className="node-name-icon">
                    <Server size={20} className="node-icon" />
                    <h3>{node}</h3>
                  </div>
                  <p>{isUp ? "Healthy" : "Unavailable"}</p>
                </div>

                <span className={`status-pill ${isUp ? "pill-up" : "pill-down"}`}>
                  {isUp ? (
                    <CheckCircle size={14} className="status-icon" />
                  ) : (
                    <AlertCircle size={14} className="status-icon" />
                  )}
                  <span className="status-text">{status}</span>
                </span>
              </div>

              <div className="node-metrics">
                <div>
                  <span>Keys</span>
                  <b>{nodeStats.keys || 0}</b>
                </div>

                <div>
                  <span>Requests</span>
                  <b>{nodeStats.requests || 0}</b>
                </div>

                <div>
                  <span>Hit Rate</span>
                  <b>{nodeStats.hitRate || 0}%</b>
                </div>

                <div>
                  <span>Recovered</span>
                  <b>{nodeStats.recovered || 0}</b>
                </div>
              </div>

              <div className="node-actions">
                {/* SDE-1 Guardrail: Disable button if node is already down to prevent pipeline flood */}
                <button 
                  className="danger-btn node-action-btn" 
                  onClick={() => onKillNode(node)}
                  disabled={!isUp}
                >
                  Kill
                </button>

                {/* SDE-1 Guardrail: Disable button if node is already up */}
                <button
                  className="success-btn node-action-btn"
                  onClick={() => onRecoverNode(node)}
                  disabled={isUp}
                >
                  Recover
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}