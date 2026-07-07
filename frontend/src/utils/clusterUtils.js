// Helper utility to turn "hh:mm:ss AM/PM" into a raw sortable timestamp number
const parseTimeToMs = (timeStr) => {
  if (!timeStr) return 0;
  const parts = timeStr.split(" ");
  const time = parts[0];
  const modifier = parts[1];
  
  let [hours, minutes, seconds] = time.split(":").map(Number);
  
  if (modifier === "PM" && hours < 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;
  
  const d = new Date();
  d.setHours(hours, minutes, seconds, 0);
  return d.getTime();
};

export const mergeEvents = (serverEvents = [], localEvents = []) => {
  const hasBeenClearedLocally = localEvents.some(e => e.type === "CLEAR");
  const activeServerEvents = hasBeenClearedLocally ? [] : serverEvents;

  // Normalize incoming properties so they uniformly map to timestamps
  const normalizedServer = activeServerEvents.map(e => ({
    timestamp: e.timestamp || Date.now(),
    type: e.type,
    message: e.message
  }));

  const combined = [...localEvents, ...normalizedServer];
  const seen = new Set();

  return combined
    .filter((event) => {
      // Unique deduplication token configuration
      const id = `${event.timestamp}-${event.type}-${event.message}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    // Sort cleanly using pure numbers (highest timestamp = newest = top)
    .sort((a, b) => b.timestamp - a.timestamp)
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