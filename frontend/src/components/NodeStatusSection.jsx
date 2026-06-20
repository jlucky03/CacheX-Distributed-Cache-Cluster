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

          return (
            <div
              className={`node-card ${status === "UP" ? "node-up" : "node-down"}`}
              key={node}
            >
              <div className="node-card-header">
                <div>
                  <h3>{node}</h3>
                  <p>{status === "UP" ? "Healthy" : "Unavailable"}</p>
                </div>

                <span
                  className={`status-pill ${
                    status === "UP" ? "pill-up" : "pill-down"
                  }`}
                >
                  {status}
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
                <button className="danger-btn" onClick={() => onKillNode(node)}>
                  Kill
                </button>

                <button
                  className="success-btn"
                  onClick={() => onRecoverNode(node)}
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