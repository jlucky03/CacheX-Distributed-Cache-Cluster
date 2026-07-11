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
  if (typeof result === "object") return result;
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
      addLocalEvent("NODE_ADD_BLOCKED", "Maximum demo nodes reached.");
      return;
    }
    setIsProcessing(true);
    try {
      const command = `ADD_NODE ${nextNode.name} ${nextNode.host} ${nextNode.port}`;
      const res = await sendClusterCommand(command);
      const message = res.data?.result || "";
      const moved = extractMovedCount(message);
      addLocalEvent("NODE_ADDED", `${nextNode.name} joined cluster`);
      addLocalEvent("REBALANCE_COMPLETED", `${moved} keys moved after ${nextNode.name} joined`);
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
    if (existing.includes("Node5")) target = "Node5";
    else if (existing.includes("Node4")) target = "Node4";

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
      addLocalEvent("REBALANCE_COMPLETED", `${moved} keys moved after ${target} removal`);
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
    if (!window.confirm("⚠️ CRITICAL ACTION: Wiping cache entries?")) return;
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
      // Backend handles exact formatting, local appends iteration counts accurately
      addLocalEvent("LOAD_TEST", `Load test triggered for ${loadCount} key operations`);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to run load test");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 p-6 bg-slate-950 text-slate-100 min-h-screen">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Cache Operations</h1>
        <p className="text-sm text-slate-400 mt-1">
          Perform cache commands, routing lookups, node administration, and load testing.
        </p>
      </div>

      {/* Responsive Grid Layout Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Panel 1: Key-Value Command */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white mb-2">Key-Value Command</h3>
            <p className="text-xs text-slate-400 mb-4">Run SET, GET, and DELETE operations against the cluster.</p>

            <div className="space-y-3">
              <input
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 outline-none transition-colors text-sm"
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
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 outline-none transition-colors text-sm"
                placeholder="Value e.g. lucky"
                value={value}
                disabled={isProcessing}
                onChange={(e) => setValue(e.target.value)}
              />

              <input
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-lg p-2.5 text-slate-100 placeholder-slate-500 outline-none transition-colors text-sm font-mono"
                placeholder="TTL seconds, 0 = no expiry"
                type="number"
                value={ttl}
                disabled={isProcessing}
                onChange={(e) => setTtl(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-6">
            <button className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium p-2.5 rounded-lg transition-colors text-xs" onClick={setCache} disabled={isProcessing}>
              {isProcessing ? "..." : "SET"}
            </button>
            <button className="bg-blue-600 hover:bg-blue-500 text-white font-medium p-2.5 rounded-lg transition-colors text-xs" onClick={getCache} disabled={isProcessing}>
              {isProcessing ? "..." : "GET"}
            </button>
            <button className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium p-2.5 rounded-lg transition-colors text-xs" onClick={deleteCache} disabled={isProcessing}>
              {isProcessing ? "..." : "DELETE"}
            </button>
            <button className="border border-red-900/50 bg-red-950/20 hover:bg-red-950/40 text-red-400 font-medium p-2.5 rounded-lg transition-colors text-xs" onClick={clearCluster} disabled={isProcessing}>
              Wipe Cluster
            </button>
          </div>
        </div>

        {/* Panel 2: Cluster Administration */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white mb-2">Cluster Administration</h3>
            <p className="text-xs text-slate-400 mb-4">Dynamically add or remove optional core cache node partitions.</p>

            <div className="space-y-2 text-sm bg-slate-950/50 border border-slate-800/60 p-4 rounded-lg text-slate-300">
              <div className="flex justify-between"><span>Base Core Nodes:</span> <span className="font-mono text-slate-400">3</span></div>
              <div className="flex justify-between"><span>Max Bounds:</span> <span className="font-mono text-slate-400">5</span></div>
              <div className="flex justify-between"><span>Active Ring Members:</span> <span className="font-mono text-emerald-400 font-bold">{Object.keys(nodes || {}).length}</span></div>
            </div>
          </div>

          <div className="space-y-2 mt-6">
            <button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium p-2.5 rounded-lg transition-colors text-xs" onClick={addNode} disabled={isProcessing}>
              Add Elastic Node
            </button>
            <button className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium p-2.5 rounded-lg transition-colors text-xs" onClick={removeLastOptionalNode} disabled={isProcessing}>
              Remove Last Node
            </button>
          </div>
        </div>

        {/* Panel 3: Load Testing */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white mb-2">Load Testing</h3>
            <p className="text-xs text-slate-400 mb-4">Inject mock requests to evaluate throughput speeds and hit rates.</p>

            <input
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-lg p-2.5 text-slate-100 outline-none transition-colors font-mono text-center text-lg"
              type="number"
              value={loadCount}
              disabled={isProcessing}
              onChange={(e) => setLoadCount(e.target.value)}
            />
          </div>

          <button className="w-full bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold p-3 rounded-lg transition-colors text-xs tracking-wide mt-6" onClick={runLoadTest} disabled={isProcessing}>
            {isProcessing ? "Executing Test Stream..." : "RUN BENCHMARK TEST"}
          </button>
        </div>
      </div>

      {/* Load Test Dashboard Panel Metrics */}
      {loadResult && (
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-semibold text-amber-400">🚀 Load Test Benchmark Results</h3>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-center">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
              <span className="block text-xs text-slate-400">Keys Sampled</span>
              <b className="text-lg text-white font-mono">{loadResult.keysInserted}</b>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
              <span className="block text-xs text-slate-400">Writes executed</span>
              <b className="text-lg text-emerald-400 font-mono">{loadResult.writes}</b>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
              <span className="block text-xs text-slate-400">Reads checked</span>
              <b className="text-lg text-blue-400 font-mono">{loadResult.reads}</b>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
              <span className="block text-xs text-slate-400">Total Commands</span>
              <b className="text-lg text-white font-mono">{loadResult.totalOperations}</b>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
              <span className="block text-xs text-slate-400">Cache Hits</span>
              <b className="text-lg text-teal-400 font-mono">{loadResult.hits}</b>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
              <span className="block text-xs text-slate-400">Cache Misses</span>
              <b className="text-lg text-rose-400 font-mono">{loadResult.misses}</b>
            </div>
          </div>
        </div>
      )}

      {/* Unified Routing and JSON Code Payload Result Console */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-4 gap-2">
          <div>
            <h3 className="text-xl font-semibold text-white">Routing Evaluation Console</h3>
            <p className="text-xs text-slate-400">Inspect cluster partitioning routes and real-time JSON code contracts.</p>
          </div>

          <div className="flex items-center gap-2">
            {key && <span className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-md text-xs font-mono text-slate-300">Target Key: {key}</span>}
            {sourceBadge && (
              <span className={`px-2.5 py-1 rounded-md text-xs font-bold tracking-wider text-slate-950 ${
                normalizedBadge === 'miss' ? 'bg-rose-500' : normalizedBadge === 'replica-failover' ? 'bg-amber-500' : 'bg-emerald-500'
              }`}>
                {sourceBadge}
              </span>
            )}
          </div>
        </div>

        {/* Core consistent hashing ring assignments status info boxes */}
        {routeInfo && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800/50 flex justify-between items-center">
              <span className="text-xs text-slate-400">Primary Core Partition:</span>
              <b className="font-mono text-sm text-emerald-400">{routeInfo.primary || "-"}</b>
            </div>
            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800/50 flex justify-between items-center">
              <span className="text-xs text-slate-400">Active Replica Node:</span>
              <b className="font-mono text-sm text-blue-400">{routeInfo.replica || "-"}</b>
            </div>
            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800/50 flex justify-between items-center">
              <span className="text-xs text-slate-400">Ring Space Owners:</span>
              <b className="font-mono text-sm text-slate-300">{requestOwners.length ? requestOwners.join(", ") : "-"}</b>
            </div>
          </div>
        )}

        {/* Detailed Node JSON Attribute Values Map */}
        {parsedResult && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800/40 text-xs">
            {Object.prototype.hasOwnProperty.call(parsedResult, "value") && (
              <div className="space-y-1">
                <span className="text-slate-500 block">Payload Value:</span>
                <b className="text-slate-200 font-mono text-sm break-all">{String(parsedResult.value)}</b>
              </div>
            )}
            {parsedResult.servedBy && (
              <div className="space-y-1">
                <span className="text-slate-500 block">Served By:</span>
                <b className="text-slate-200 font-mono">{parsedResult.servedBy}</b>
              </div>
            )}
            {parsedResult.source && (
              <div className="space-y-1">
                <span className="text-slate-500 block">Route Source:</span>
                <b className="text-slate-200 font-mono">{parsedResult.source}</b>
              </div>
            )}
            {parsedResult.readQuorum && (
              <div className="space-y-1">
                <span className="text-slate-500 block">Read Quorum:</span>
                <b className="text-emerald-400 font-mono">{parsedResult.readQuorum}</b>
              </div>
            )}
          </div>
        )}

        {/* Raw Text Output Stream Blocks Fallbacks */}
        {hasTextResult && (
          <pre className="bg-slate-950 border border-slate-800 font-mono p-4 rounded-xl text-xs text-amber-400 max-h-48 overflow-y-auto whitespace-pre-wrap">
            {result}
          </pre>
        )}

        {/* Empty placeholder fallback messages layout blocks descriptions */}
        {!routeInfo && !result && (
          <div className="text-center p-8 border border-dashed border-slate-800 rounded-xl text-slate-500 text-sm bg-slate-950/20">
            Awaiting instructions. Trigger a SET, GET, DELETE or load balancing operation to parse real-time telemetry lookups.
          </div>
        )}

        {/* Secondary active hardware fallback card layout states alerts */}
        {failoverInfo && failoverInfo.source === "REPLICA_FAILOVER" && (
          <div className="bg-amber-950/20 border border-amber-900/50 p-4 rounded-xl space-y-1 text-sm">
            <h4 className="font-bold text-amber-400 flex items-center gap-1.5">⚠️ Replica Node Failover Activated</h4>
            <p className="text-slate-300 text-xs">
              Primary hardware partition <strong>{failoverInfo.originalPrimary}</strong> was detected as offline or unresponsive. 
              The distributed consensus coordinator successfully rerouted requests over to synchronized hot-replica <strong>{failoverInfo.servedBy}</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}