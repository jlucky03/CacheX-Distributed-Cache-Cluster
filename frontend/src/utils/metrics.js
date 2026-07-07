/**
 * Calculates aggregated cluster stats and health metrics for the OverviewPage Dashboard.
 * Matches the exact import required by OverviewPage.jsx
 */
export function calculateClusterMetrics(nodes, stats) {
  const totalKeys = Object.values(stats).reduce((sum, node) => sum + (node.keys || 0), 0);
  const totalRequests = Object.values(stats).reduce((sum, node) => sum + (node.requests || 0), 0);
  const totalHits = Object.values(stats).reduce((sum, node) => sum + (node.hits || 0), 0);
  const totalMisses = Object.values(stats).reduce((sum, node) => sum + (node.misses || 0), 0);
  const totalRecovered = Object.values(stats).reduce((sum, node) => sum + (node.recovered || 0), 0);

  const totalNodes = Object.keys(nodes).length;
  const activeNodes = Object.values(nodes).filter((status) => status === "UP").length;
  
  const aliveRatio = totalNodes === 0 ? 0 : activeNodes / totalNodes;
  const healthHitRate = totalHits + totalMisses === 0 ? 1 : totalHits / (totalHits + totalMisses);
  const healthScore = Math.round((aliveRatio * 0.7 + healthHitRate * 0.3) * 100);

  const overallHitRate = totalHits + totalMisses === 0
    ? 0
    : Math.round((totalHits / (totalHits + totalMisses)) * 100);

  return {
    totalKeys,
    totalRequests,
    overallHitRate,
    totalRecovered,
    healthScore,
    totalNodes,
    activeNodes
  };
}

/**
 * Processes the raw stats payload, calculates requests/sec delta, 
 * computes rolling hit rate, and appends a structured snapshot to the history array.
 * Matches the exact import required by Layout.jsx
 */
export function calculateHistorySeries(prevHistory, statsData) {
  const nodeValues = Object.values(statsData || {});
  
  const totalRequestsNow = nodeValues.reduce((sum, node) => sum + (node.requests || 0), 0);
  const totalHitsNow = nodeValues.reduce((sum, node) => sum + (node.hits || 0), 0);
  const totalMissesNow = nodeValues.reduce((sum, node) => sum + (node.misses || 0), 0);

  const hitRate = totalHitsNow + totalMissesNow === 0
    ? 0
    : Math.round((totalHitsNow / (totalHitsNow + totalMissesNow)) * 100);

  const last = prevHistory[prevHistory.length - 1];
  const now = new Date().toLocaleTimeString();

  let requestsPerSec = 0;
  if (last) {
    const diff = totalRequestsNow - last.totalRequests;
    // 3-second polling interval estimation
    requestsPerSec = Math.max(0, Math.round(diff / 3));
  }

  return [
    ...prevHistory.slice(-14), // Lock rolling window capacity
    {
      time: now,
      totalRequests: totalRequestsNow,
      requestsPerSec,
      hitRate,
    },
  ];
}