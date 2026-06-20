export const mergeEvents = (serverEvents, localEvents) => {
  const combined = [...localEvents, ...serverEvents];
  const seen = new Set();

  return combined
    .filter((event) => {
      const id = `${event.time}-${event.type}-${event.message}`;

      if (seen.has(id)) return false;

      seen.add(id);
      return true;
    })
    .slice(0, 60);
};

export const extractMovedCount = (text) => {
  const match = String(text || "").match(/moved=(\d+)/);
  return match ? match[1] : "0";
};

export const getEventImpact = (event) => {
  if (!event) return "";

  switch (event.type) {
    case "NODE_ADDED":
      return "A new cache node joined the cluster. The hash ring was updated and rebalancing may move keys to the new node.";

    case "NODE_REMOVED":
      return "A node was removed from routing. The coordinator updated the hash ring and redistributed ownership.";

    case "REBALANCE_COMPLETED":
      return "Keys were migrated according to the updated consistent hash ring.";

    case "NODE_DOWN":
      return "The node is marked unavailable. Reads may be served from replicas if data exists.";

    case "NODE_RECOVERED":
      return "The node is available again and can participate in routing.";

    case "REPLICA_FAILOVER":
      return "Primary node was unavailable, so the request was served from a replica.";

    case "LOAD_TEST":
      return "Bulk traffic was generated to test throughput, hit rate, and request trends.";

    case "CLEAR":
      return "All cache nodes were cleared.";

    case "SET":
      return "A key-value pair was written to the primary and replica nodes.";

    case "GET":
      return "A cache read request was served successfully.";

    case "MISS":
      return "The requested key was not found on its calculated owners.";

    case "DELETE":
      return "The key was removed from its primary and replica nodes.";

    default:
      return "Cluster event recorded.";
  }
};