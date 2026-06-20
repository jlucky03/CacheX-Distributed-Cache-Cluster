function formatPrometheusMetrics(totals, activeNodes, failoversTotal) {
  const definitions = [
    {
      name: "cache_hits_total",
      type: "counter",
      help: "Total cache hits across all nodes",
      value: totals.hits,
    },
    {
      name: "cache_misses_total",
      type: "counter",
      help: "Total cache misses across all nodes",
      value: totals.misses,
    },
    {
      name: "cache_requests_total",
      type: "counter",
      help: "Total cache requests across all nodes",
      value: totals.requests,
    },
    {
      name: "cache_evictions_total",
      type: "counter",
      help: "Total LRU evictions across all nodes",
      value: totals.evictions,
    },
    {
      name: "cache_expired_total",
      type: "counter",
      help: "Total expired keys across all nodes",
      value: totals.expired,
    },
    {
      name: "cache_keys_total",
      type: "gauge",
      help: "Total keys stored across all nodes",
      value: totals.keys,
    },
    {
      name: "failovers_total",
      type: "counter",
      help: "Total failover GET responses served by replica",
      value: failoversTotal,
    },
    {
      name: "active_nodes",
      type: "gauge",
      help: "Number of healthy active cache nodes",
      value: activeNodes,
    },
  ];

  return (
    definitions
      .map(
        (metric) =>
          `# HELP ${metric.name} ${metric.help}\n# TYPE ${metric.name} ${metric.type}\n${metric.name} ${metric.value}`
      )
      .join("\n\n") + "\n"
  );
}

module.exports = {
  formatPrometheusMetrics,
};