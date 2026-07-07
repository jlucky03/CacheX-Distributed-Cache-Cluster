import { useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import SummaryCards from "../components/SummaryCards";
import NodeStatusSection from "../components/NodeStatusSection";
import { killClusterNode, recoverClusterNode } from "../services/api";
import { calculateClusterMetrics } from "../utils/metrics";

export default function OverviewPage() {
  const { nodes, stats, fetchData, addLocalEvent } = useOutletContext();

  // Clean SDE-1 Polish: Delegate math logic to your pure utility function
  const {
    totalKeys,
    totalRequests,
    overallHitRate,
    totalRecovered,
    healthScore,
    totalNodes,
    activeNodes
  } = calculateClusterMetrics(nodes, stats);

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
    <div>
      <section id="overview" className="hero-header compact-hero">
        <div>
          <h1>CacheX Dashboard</h1>
          <p>
            Real-time overview of distributed cache health, node status,
            replication, failover, and WAL recovery.
          </p>
        </div>
      </section>

      <SummaryCards
        healthScore={healthScore}
        totalKeys={totalKeys}
        totalRequests={totalRequests}
        overallHitRate={overallHitRate}
        totalRecovered={totalRecovered}
      />

      {/* Unified Section Header */}
      <section className="dashboard-section-header">
        <div>
          <h2>Node Status</h2>
          <p>Monitor and control cache node availability.</p>
        </div>

        <div className="node-summary-pills">
          <span>Total: {totalNodes}</span>
          <span className="success-text">Healthy: {activeNodes}</span>
          <span className="danger-text">Down: {totalNodes - activeNodes}</span>
        </div>
      </section>

      {/* Render Node Grid Cards */}
      <NodeStatusSection
        nodes={nodes}
        stats={stats}
        onKillNode={killNode}
        onRecoverNode={recoverNode}
      />

      {/* Cluster Information Blueprint */}
      <section className="stat" style={{ marginTop: "24px" }}>
        <h3>Cluster Information</h3>
        <div className="metric-list">
          <p><span>Replication Factor</span><b>2</b></p>
          <p><span>Read Quorum</span><b>R=1</b></p>
          <p><span>Write Quorum</span><b>W=2</b></p>
          <p><span>Hashing</span><b>Consistent</b></p>
          <p><span>Eviction</span><b>LRU</b></p>
          <p><span>Recovery</span><b>WAL</b></p>
        </div>
      </section>
    </div>
  );
}