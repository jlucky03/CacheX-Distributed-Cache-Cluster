export function SummaryCardSkeleton() {
  return (
    <div className="summary-card">
      <div className="card-header">
        <div className="skeleton skeleton-icon"></div>
        <div className="skeleton skeleton-label" style={{ width: "100px" }}></div>
      </div>
      <div className="skeleton skeleton-value"></div>
      <div className="skeleton skeleton-status" style={{ marginTop: "8px" }}></div>
    </div>
  );
}

export function SummaryCardsLoader() {
  return (
    <div className="summary-cards">
      {[...Array(5)].map((_, i) => (
        <SummaryCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function NodeCardSkeleton() {
  return (
    <div className="node-card skeleton-card">
      <div className="node-card-header">
        <div className="node-card-title">
          <div className="node-name-icon">
            <div className="skeleton skeleton-icon"></div>
            <div className="skeleton skeleton-label" style={{ width: "80px" }}></div>
          </div>
          <div className="skeleton skeleton-label" style={{ width: "120px", marginTop: "6px" }}></div>
        </div>
        <div className="skeleton skeleton-badge"></div>
      </div>
      <div className="node-metrics">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="metric-item">
            <div className="skeleton skeleton-label" style={{ width: "60px" }}></div>
            <div className="skeleton skeleton-value" style={{ marginTop: "8px" }}></div>
          </div>
        ))}
      </div>
      <div className="node-actions">
        <div className="skeleton skeleton-button"></div>
        <div className="skeleton skeleton-button"></div>
      </div>
    </div>
  );
}

export function NodesGridLoader() {
  return (
    <div className="node-grid">
      {[...Array(3)].map((_, i) => (
        <NodeCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="chart-card">
      <div className="chart-card-header">
        <div className="skeleton skeleton-label" style={{ width: "150px" }}></div>
      </div>
      <div className="skeleton" style={{ height: "260px", borderRadius: "12px" }}></div>
    </div>
  );
}

export function OperationCardSkeleton() {
  return (
    <div className="operation-card">
      <div className="skeleton skeleton-label" style={{ width: "120px" }}></div>
      <div className="skeleton skeleton-text" style={{ marginTop: "12px" }}></div>
      <div className="skeleton skeleton-text" style={{ marginTop: "8px", width: "80%" }}></div>
      <div className="form-grid" style={{ marginTop: "14px" }}>
        <div className="skeleton skeleton-input"></div>
        <div className="skeleton skeleton-input"></div>
      </div>
      <div className="skeleton skeleton-button" style={{ marginTop: "12px" }}></div>
    </div>
  );
}

export function EventTimelineSkeleton() {
  return (
    <div className="events-panel">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="event-card">
          <div className="skeleton skeleton-label" style={{ width: "100px" }}></div>
          <div className="skeleton skeleton-badge" style={{ marginTop: "8px", width: "120px" }}></div>
          <div className="skeleton skeleton-text" style={{ marginTop: "8px" }}></div>
        </div>
      ))}
    </div>
  );
}
