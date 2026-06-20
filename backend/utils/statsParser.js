function parseStats(str) {
  if (str === "DOWN") return { status: "DOWN" };

  const obj = { status: "UP" };

  str.split(" ").forEach((part) => {
    const [key, value] = part.split("=");
    obj[key] = Number(value);
  });

  const hits = obj.hits || 0;
  const misses = obj.misses || 0;
  const total = hits + misses;

  obj.hitRate = total === 0 ? 0 : Math.round((hits / total) * 100);

  return obj;
}

function aggregateClusterMetrics(rawStats) {
  const totals = {
    hits: 0,
    misses: 0,
    requests: 0,
    evictions: 0,
    expired: 0,
    keys: 0,
  };

  for (const node in rawStats) {
    const stats = parseStats(rawStats[node]);

    if (stats.status === "DOWN") continue;

    totals.hits += stats.hits || 0;
    totals.misses += stats.misses || 0;
    totals.requests += stats.requests || 0;
    totals.evictions += stats.evictions || 0;
    totals.expired += stats.expired || 0;
    totals.keys += stats.keys || 0;
  }

  return totals;
}

function countActiveNodes(rawNodes) {
  return Object.values(rawNodes).filter((status) => status === "UP").length;
}

module.exports = {
  parseStats,
  aggregateClusterMetrics,
  countActiveNodes,
};