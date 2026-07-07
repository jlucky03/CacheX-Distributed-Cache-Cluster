import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import {
  setCacheKey,
  getCacheKey,
  deleteCacheKey,
  getRoutingInfo,
  sendClusterCommand,
  clearClusterData,
  runClusterLoadTest,
} from "../services/api";
import { extractMovedCount } from "../utils/clusterUtils";

function parseCacheResult(result) {
  if (!result) return null;

  if (typeof result === "object") {
    return result;
  }

  try {
    return JSON.parse(result);
  } catch {
    return null;
  }
}

export default function OperationsPage() {
  const { nodes, fetchData, addLocalEvent } = useOutletContext();

  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [ttl, setTtl] = useState(0);
  const [result, setResult] = useState("");
  const [routeInfo, setRouteInfo] = useState(null);
  const [failoverInfo, setFailoverInfo] = useState(null);
  const [routeFromGet, setRouteFromGet] = useState(false);
  const [loadCount, setLoadCount] = useState(100);
  const [loadResult, setLoadResult] = useState(null);
  
  // SDE-1 Guardrail: Single inflight request tracker
  const [isProcessing, setIsProcessing] = useState(false);

  const optionalNodes = [
    { name: "Node4", host: "node4", port: 5004 },
    { name: "Node5", host: "node5", port: 5005 },
  ];

  const requestOwners = routeInfo?.owners || [];
  const parsedResult = parseCacheResult(result);
  const hasTextResult = Boolean(result) && !parsedResult;
  const sourceBadge = parsedResult?.source || failoverInfo?.source;
  const normalizedBadge = sourceBadge?.toLowerCase().replace(/_/g, "-");

  const fetchRoute = async () => {
    const trimmedKey = key.trim();
    if (!trimmedKey) return;

    try {
      const res = await getRoutingInfo(trimmedKey);
      setRouteInfo(res.data);
    } catch (error) {
      console.error(error);
      setRouteInfo(null);
    }
  };

  const setCache = async () => {
    const trimmedKey = key.trim();
    if (!trimmedKey || !value) {
      setResult("Key and value required");
      return;
    }

    setRouteInfo(null);
    setFailoverInfo(null);
    setRouteFromGet(false);
    setIsProcessing(true);

    try {
      const res = await setCacheKey({ key: trimmedKey, value, ttl: Number(ttl) });
      setResult(JSON.stringify(res.data, null, 2));
      addLocalEvent("SET", `SET ${trimmedKey} stored with ttl=${ttl}`);
      toast.success("✅ Key Stored Successfully");
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to set cache key");
    } finally {
      setIsProcessing(false);
    }
  };

  const getCache = async () => {
    const trimmedKey = key.trim();
    if (!trimmedKey) {
      setResult("Key required");
      return;
    }

    setIsProcessing(true);
    await fetchRoute();
    setRouteFromGet(true);

    try {
      const res = await getCacheKey(trimmedKey);
      setResult(JSON.stringify(res.data, null, 2));

      if (res.data.source === "MISS") {
        addLocalEvent("MISS", `${trimmedKey} not found`);
        toast.error("❌ Key Not Found");
        setFailoverInfo(null);
      } else if (res.data.source === "REPLICA_FAILOVER") {
        addLocalEvent(
          "REPLICA_FAILOVER",
          `${trimmedKey} served by ${res.data.servedBy}; original primary ${res.data.originalPrimary}`
        );
        toast.warning("⚠️ Failover Activated");
        setFailoverInfo(res.data);
      } else {
        addLocalEvent(
          "GET",
          `${trimmedKey} served by ${res.data.source?.toLowerCase()} ${res.data.servedBy}`
        );
        toast.info("🔍 Cache Hit");
        setFailoverInfo(null);
      }

      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to get cache key");
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteCache = async () => {
    const trimmedKey = key.trim();
    if (!trimmedKey) {
      setResult("Key required");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await deleteCacheKey(trimmedKey);
      setResult(JSON.stringify(res.data, null, 2));
      addLocalEvent("DELETE", `DELETE ${trimmedKey}`);
      setRouteInfo(null);
      setFailoverInfo(null);
      setRouteFromGet(false);
      toast.error("🗑️ Key Deleted");
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete cache key");
    } finally {
      setIsProcessing(false);
    }
  };

  const addNode = async () => {
    const existing = Object.keys(nodes || {});
    const nextNode = optionalNodes.find((node) => !existing.includes(node.name));

    if (!nextNode) {
      toast.warning("Maximum demo nodes reached. Node4 and Node5 are already active.");
      addLocalEvent(
        "NODE_ADD_BLOCKED",
        "Maximum demo nodes reached. Only Node4 and Node5 are pre-provisioned."
      );
      return;
    }

    setIsProcessing(true);
    try {
      const command = `ADD_NODE ${nextNode.name} ${nextNode.host} ${nextNode.port}`;
      const res = await sendClusterCommand(command);
      const message = res.data?.result || "";
      const moved = extractMovedCount(message);

      addLocalEvent("NODE_ADDED", `${nextNode.name} joined cluster`);
      addLocalEvent(
        "REBALANCE_COMPLETED",
        `${moved} keys moved after ${nextNode.name} joined`
      );
      toast.success(`${nextNode.name} added`);
      fetchData();
    } catch (error) {
      console.error(error);
      addLocalEvent("NODE_ADD_FAILED", "Node could not be added");
      toast.error("Node add failed");
    } finally {
      setIsProcessing(false);
    }
  };

  const removeLastOptionalNode = async () => {
    const existing = Object.keys(nodes || {});
    let target = null;

    if (existing.includes("Node5")) {
      target = "Node5";
    } else if (existing.includes("Node4")) {
      target = "Node4";
    }

    if (!target) {
      toast.warning("No optional node available to remove.");
      addLocalEvent("NODE_REMOVE_BLOCKED", "No optional node available to remove.");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await sendClusterCommand(`REMOVE_NODE ${target}`);
      const message = res.data?.result || "";
      const moved = extractMovedCount(message);

      addLocalEvent("NODE_REMOVED", `${target} removed from cluster`);
      addLocalEvent(
        "REBALANCE_COMPLETED",
        `${moved} keys moved after ${target} removal`
      );
      toast.warning(`${target} removed`);
      fetchData();
    } catch (error) {
      console.error(error);
      addLocalEvent("NODE_REMOVE_FAILED", `${target} could not be removed`);
      toast.error("Node remove failed");
    } finally {
      setIsProcessing(false);
    }
  };

  const clearCluster = async () => {
    // SDE-1 Defensive UX: Explicit Confirmation Guardrail
    if (!window.confirm("⚠️ CRITICAL ACTION: Are you sure you want to completely clear all cluster partition keys? This will wipe your cache data entries.")) {
      return;
    }

    setIsProcessing(true);
    try {
      await clearClusterData();
      
      setResult("");
      setKey("");
      setValue("");
      setTtl(0);
      setRouteInfo(null);
      setFailoverInfo(null);
      setRouteFromGet(false);
      setLoadResult(null);
      
      addLocalEvent("CLEAR", "Cluster cleared");
      toast.error("🧹 Cluster Cleared");
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to clear cluster");
    } finally {
      setIsProcessing(false);
    }
  };

  const runLoadTest = async () => {
    setIsProcessing(true);
    try {
      setResult("Running load test...");
      setRouteInfo(null);
      setFailoverInfo(null);
      setRouteFromGet(false);

      const res = await runClusterLoadTest(Number(loadCount));
      setLoadResult(res.data);
      setResult(JSON.stringify(res.data, null, 2));
      addLocalEvent("LOAD_TEST", `Load test completed with ${loadCount} requests`);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to run load test");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div>
      <section id="operations">
        <h1>Cache Operations</h1>
        <p>
          Perform cache commands, routing lookups, node administration, and load testing.
        </p>
      </section>

      <div className="operations-panel">
        <div className="operation-card">
          <h3>Key-Value Command</h3>
          <p>Run SET, GET, and DELETE operations against the distributed cache cluster.</p>

          <div className="form-grid">
            <input
              placeholder="Key e.g. user1"
              value={key}
              disabled={isProcessing}
              onChange={(e) => {
                const nextKey = e.target.value;
                setKey(nextKey);

                if (!nextKey.trim()) {
                  setRouteInfo(null);
                  setFailoverInfo(null);
                  setRouteFromGet(false);
                }
              }}
            />

            <input
              placeholder="Value e.g. lucky"
              value={value}
              disabled={isProcessing}
              onChange={(e) => setValue(e.target.value)}
            />

            <input
              placeholder="TTL seconds, 0 = no expiry"
              type="number"
              value={ttl}
              disabled={isProcessing}
              onChange={(e) => setTtl(e.target.value)}
            />
          </div>

          <div className="operation-actions">
            <button className="primary-btn" onClick={setCache} disabled={isProcessing}>
              {isProcessing ? "..." : "SET"}
            </button>

            <button className="secondary-btn" onClick={getCache} disabled={isProcessing}>
              {isProcessing ? "..." : "GET"}
            </button>

            <button className="danger-btn" onClick={deleteCache} disabled={isProcessing}>
              {isProcessing ? "..." : "DELETE"}
            </button>

            <button className="danger-outline-btn" onClick={clearCluster} disabled={isProcessing}>
              Clear Cluster
            </button>
          </div>
        </div>

        <div className="operation-card">
          <h3>Cluster Administration</h3>
          <p>
            Dynamically add or remove optional cache nodes. Membership changes update
            the hash ring and trigger automatic rebalancing.
          </p>

          <div className="node-metrics">
            <div>
              <span>Base Nodes</span>
              <b>3</b>
            </div>

            <div>
              <span>Max Nodes</span>
              <b>5</b>
            </div>

            <div>
              <span>Active Nodes</span>
              <b>{Object.keys(nodes || {}).length}</b>
            </div>
          </div>

          <div className="operation-actions">
            <button className="success-btn" onClick={addNode} disabled={isProcessing}>
              Add Node
            </button>

            <button className="danger-btn" onClick={removeLastOptionalNode} disabled={isProcessing}>
              Remove Extra Node
            </button>
          </div>
        </div>

        <div className="operation-card">
          <h3>Load Testing</h3>
          <p>Generate traffic to test throughput, request rate, and hit rate charts.</p>

          <div className="form-grid single">
            <input
              placeholder="Load Count"
              type="number"
              value={loadCount}
              disabled={isProcessing}
              onChange={(e) => setLoadCount(e.target.value)}
            />
          </div>

          <button className="warning-btn" onClick={runLoadTest} disabled={isProcessing}>
            {isProcessing ? "Running..." : "Run Load Test"}
          </button>
        </div>
      </div>

      {loadResult && (
        <div className="route-card">
          <h3>🚀 Load Test Benchmark</h3>

          <div className="node-metrics">
            <div>
              <span>Keys Inserted</span>
              <b>{loadResult.keysInserted}</b>
            </div>

            <div>
              <span>Writes</span>
              <b>{loadResult.writes}</b>
            </div>

            <div>
              <span>Reads</span>
              <b>{loadResult.reads}</b>
            </div>

            <div>
              <span>Total Operations</span>
              <b>{loadResult.totalOperations}</b>
            </div>

            <div>
              <span>Hits</span>
              <b>{loadResult.hits}</b>
            </div>

            <div>
              <span>Misses</span>
              <b>{loadResult.misses}</b>
            </div>
          </div>
        </div>
      )}

      <div className="route-card operation-result-card">
        <div className="result-header">
          <div>
            <h3>Routing / Result</h3>
            <p>Inspect the selected key route and the latest cache response.</p>
          </div>

          <div className="result-meta">
            {key && <span className="key-chip">Key: {key}</span>}
            {sourceBadge && (
              <span className={`status-badge badge-${normalizedBadge}`}>
                {sourceBadge}
              </span>
            )}
          </div>
        </div>

        {routeInfo && (
          <div className="routing-grid">
            <div className="route-info-box primary-route">
              <span>Primary</span>
              <b>{routeInfo.primary || "-"}</b>
            </div>

            <div className="route-info-box replica-route">
              <span>Replica</span>
              <b>{routeInfo.replica || "-"}</b>
            </div>

            <div className="route-info-box owners-route">
              <span>Owners</span>
              <b>{requestOwners.length ? requestOwners.join(", ") : "-"}</b>
            </div>
          </div>
        )}

        {parsedResult && (
          <div className="result-grid responsive-result-grid">
            {Object.prototype.hasOwnProperty.call(parsedResult, "value") && (
              <div className="result-box">
                <span>Value</span>
                <b>{String(parsedResult.value)}</b>
              </div>
            )}

            {parsedResult.servedBy && (
              <div className="result-box">
                <span>Served By</span>
                <b>{parsedResult.servedBy}</b>
              </div>
            )}

            {parsedResult.originalPrimary && (
              <div className="result-box">
                <span>Original Primary</span>
                <b>{parsedResult.originalPrimary}</b>
              </div>
            )}

            {parsedResult.source && (
              <div className="result-box">
                <span>Source</span>
                <b>{parsedResult.source}</b>
              </div>
            )}

            {parsedResult.readQuorum && (
              <div className="result-box">
                <span>Read Quorum</span>
                <b>{parsedResult.readQuorum}</b>
              </div>
            )}

            {parsedResult.writeQuorum && (
              <div className="result-box">
                <span>Write Quorum</span>
                <b>{parsedResult.writeQuorum}</b>
              </div>
            )}

            {parsedResult.result && (
              <div className="result-box wide">
                <span>Result</span>
                <b>{String(parsedResult.result)}</b>
              </div>
            )}
          </div>
        )}

        {hasTextResult && <div className="plain-result compact">{result}</div>}

        {!routeInfo && !result && (
          <div className="empty-result compact-empty">
            Run SET, GET, DELETE, or routing operation to see result here.
          </div>
        )}

        {failoverInfo && failoverInfo.source === "REPLICA_FAILOVER" && (
          <div className="failover-card compact-failover">
            <h3>Failover Activated</h3>
            <p>
              Primary <strong>{failoverInfo.originalPrimary}</strong> was unavailable,
              so the request was served by replica{" "}
              <strong>{failoverInfo.servedBy}</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}