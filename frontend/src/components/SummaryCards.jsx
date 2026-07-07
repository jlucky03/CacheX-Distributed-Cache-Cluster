import {
  Activity,
  Database,
  Zap,
  Target,
  RotateCcw,
} from "lucide-react";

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

  const getHealthStatus = () => {
    if (healthScore >= 80) return "Excellent";
    if (healthScore >= 60) return "Good";
    if (healthScore >= 40) return "Fair";
    return "Critical";
  };

  return (
    <div className="summary-cards">
      <div className="summary-card summary-card-health">
        <div className="card-header">
          <Activity size={20} className="card-icon" />
          <h3>Cluster Health</h3>
        </div>
        <h1 className={getHealthClass()}>{healthScore}%</h1>
        <p className="card-status">{getHealthStatus()}</p>
      </div>

      <div className="summary-card summary-card-keys">
        <div className="card-header">
          <Database size={20} className="card-icon" />
          <h3>Total Keys</h3>
        </div>
        <h1>{totalKeys}</h1>
        <p className="card-status">Stored</p>
      </div>

      <div className="summary-card summary-card-requests">
        <div className="card-header">
          <Zap size={20} className="card-icon" />
          <h3>Total Requests</h3>
        </div>
        <h1>{totalRequests}</h1>
        <p className="card-status">Processed</p>
      </div>

      <div className="summary-card summary-card-hitrate">
        <div className="card-header">
          <Target size={20} className="card-icon" />
          <h3>Hit Rate</h3>
        </div>
        <h1>{overallHitRate}%</h1>
        <p className="card-status">Efficiency</p>
      </div>

      <div className="summary-card summary-card-recovered">
        <div className="card-header">
          <RotateCcw size={20} className="card-icon" />
          <h3>Recovered</h3>
        </div>
        <h1>{totalRecovered}</h1>
        <p className="card-status">Restored</p>
      </div>
    </div>
  );
}