export default function SummaryCards({
  healthScore,
  totalKeys,
  totalRequests,
  overallHitRate,
  totalRecovered,
}) {
  const getHealthClass = () => {
    if (healthScore >= 80) return "health-good";
    if (healthScore >= 50) return "health-warn";
    return "health-bad";
  };

  return (
    <div className="summary-cards">
      <div className="summary-card">
        <h3>Cluster Health</h3>
        <h1 className={getHealthClass()}>{healthScore}%</h1>
      </div>

      <div className="summary-card">
        <h3>Total Keys</h3>
        <h1>{totalKeys}</h1>
      </div>

      <div className="summary-card">
        <h3>Total Requests</h3>
        <h1>{totalRequests}</h1>
      </div>

      <div className="summary-card">
        <h3>Hit Rate</h3>
        <h1>{overallHitRate}%</h1>
      </div>

      <div className="summary-card">
        <h3>Recovered</h3>
        <h1>{totalRecovered}</h1>
      </div>
    </div>
  );
}