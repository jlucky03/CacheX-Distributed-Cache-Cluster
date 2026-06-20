const { sendCommand } = require("../services/coordinatorClient");
const {
  aggregateClusterMetrics,
  countActiveNodes,
} = require("../utils/statsParser");
const { formatPrometheusMetrics } = require("../utils/prometheus");

let failoversTotalRef = null;

function setMetricsFailoverCounter(ref) {
  failoversTotalRef = ref;
}

async function getMetrics(req, res) {
  const contentType = "text/plain; version=0.0.4; charset=utf-8";
  res.set("Content-Type", contentType);

  const failoversTotal = failoversTotalRef?.getValue?.() || 0;

  try {
    const [statsResult, nodesResult] = await Promise.all([
      sendCommand("CLUSTER_STATS"),
      sendCommand("NODES"),
    ]);

    const rawStats = JSON.parse(statsResult);
    const rawNodes = JSON.parse(nodesResult);
    const totals = aggregateClusterMetrics(rawStats);
    const activeNodes = countActiveNodes(rawNodes);

    res.send(formatPrometheusMetrics(totals, activeNodes, failoversTotal));
  } catch {
    const emptyTotals = {
      hits: 0,
      misses: 0,
      requests: 0,
      evictions: 0,
      expired: 0,
      keys: 0,
    };

    res.status(503).send(formatPrometheusMetrics(emptyTotals, 0, failoversTotal));
  }
}

module.exports = {
  getMetrics,
  setMetricsFailoverCounter,
};