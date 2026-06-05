import { useEffect, useState } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  ResponsiveContainer,
} from "recharts";
import "./App.css";
import {
  LayoutDashboard,
  Server,
  Activity,
  Terminal,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

const API = "http://localhost:3000";

function App() {
  const [nodes, setNodes] = useState({});
  const [stats, setStats] = useState({});
  const [events, setEvents] = useState([]);
  const [history, setHistory] = useState([]);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [ttl, setTtl] = useState(0);
  const [result, setResult] = useState("");
  const [loadCount, setLoadCount] = useState(100);
  const [loadResult, setLoadResult] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [failoverInfo, setFailoverInfo] = useState(null);
  const [routeFromGet, setRouteFromGet] = useState(false);
  const [topKeys, setTopKeys] = useState([]);

  const totalKeys = Object.values(stats).reduce(
  (sum, node) => sum + (node.keys || 0),
  0
);

const totalRequests = Object.values(stats).reduce(
  (sum, node) => sum + (node.requests || 0),
  0
);

const totalRecovered = Object.values(stats).reduce(
  (sum, node) => sum + (node.recovered || 0),
  0
);

const totalHits = Object.values(stats).reduce(
  (sum, node) => sum + (node.hits || 0),
  0
);

const totalMisses = Object.values(stats).reduce(
  (sum, node) => sum + (node.misses || 0),
  0
);

const totalNodes = Object.keys(nodes).length;
const aliveNodes = Object.values(nodes).filter((status) => status === "UP").length;
const aliveRatio = totalNodes === 0 ? 0 : aliveNodes / totalNodes;
const healthHitRate = totalHits + totalMisses === 0 ? 1 : totalHits / (totalHits + totalMisses);
const healthScore = Math.round((aliveRatio * 0.7 + healthHitRate * 0.3) * 100);

const overallHitRate =
  totalHits + totalMisses === 0
    ? 0
    : Math.round(
        (totalHits / (totalHits + totalMisses)) * 100
      );

  const fetchData = async () => {
    const n = await axios.get(`${API}/cluster/nodes`);
    const s = await axios.get(`${API}/cluster/stats`);
    const e = await axios.get(`${API}/cluster/events`);
    const t = await axios.get(`${API}/cluster/topkeys`);
setTopKeys(t.data);

    setNodes(n.data);
    setStats(s.data);
    setEvents(e.data);

    const totalRequests = Object.values(s.data).reduce(
      (sum, node) => sum + (node.requests || 0),
      0
    );

    const totalHits = Object.values(s.data).reduce(
      (sum, node) => sum + (node.hits || 0),
      0
    );

    const totalMisses = Object.values(s.data).reduce(
      (sum, node) => sum + (node.misses || 0),
      0
    );

    const hitRate =
      totalHits + totalMisses === 0
        ? 0
        : Math.round((totalHits / (totalHits + totalMisses)) * 100);

    setHistory((prev) => {
      const last = prev[prev.length - 1];
      const now = new Date().toLocaleTimeString();

      let requestsPerSec = 0;

      if (last) {
        const diff = totalRequests - last.totalRequests;
        requestsPerSec = Math.max(0, Math.round(diff / 5));
      }

      return [
        ...prev.slice(-15),
        {
          time: now,
          totalRequests,
          requestsPerSec,
          hitRate,
        },
      ];
    });
  };

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, 5000);
    return () => clearInterval(id);
  }, []);

  const fetchRoute = async () => {
  if (!key) return;

  const res = await axios.get(`${API}/routing/${key}`);
  setRouteInfo(res.data);
};

const setCache = async () => {
  if (!key || !value) {
    setResult("Key and value required");
    return;
  }

  setRouteInfo(null);
  setFailoverInfo(null);
  setRouteFromGet(false);

  const res = await axios.post(`${API}/cache/set`, {
    key,
    value,
    ttl: Number(ttl),
  });

  setResult(JSON.stringify(res.data, null, 2));
  toast.success("✅ Key Stored Successfully");
  fetchData();
};

const getCache = async () => {
  if (!key) {
    setResult("Key required");
    return;
  }

  await fetchRoute();
  setRouteFromGet(true);

  const res = await axios.get(`${API}/cache/get/${key}`);

  setResult(JSON.stringify(res.data, null, 2));

  if (res.data.source === "MISS") {
    toast.error("❌ Key Not Found");
    setFailoverInfo(null);
  } else if (res.data.source === "REPLICA_FAILOVER") {
    toast.warning("⚠️ Failover Activated");
    setFailoverInfo(res.data);
  } else {
    toast.info("🔍 Cache Hit");
    setFailoverInfo(null);
  }

  fetchData();
};

const deleteCache = async () => {
  if (!key) {
    setResult("Key required");
    return;
  }

  const res = await axios.delete(
    `${API}/cache/delete/${key}`
  );

  setResult(JSON.stringify(res.data, null, 2));

  setRouteInfo(null);
  setFailoverInfo(null);
  setRouteFromGet(false);
  toast.error("🗑️ Key Deleted");

  fetchData();
};

  const killNode = async (node) => {
    await axios.post(`${API}/cluster/kill/${node}`);
    fetchData();
  };

  const recoverNode = async (node) => {
    await axios.post(`${API}/cluster/recover/${node}`);
    fetchData();
  };

  const clearCluster = async () => {
    await axios.post(`${API}/cluster/clear`);
    setResult("Cluster cleared");
    setHistory([]);
    setRouteInfo(null);
    setFailoverInfo(null);
    setRouteFromGet(false);
    toast.error("🧹 Cluster Cleared");
    fetchData();
  };

  const runLoadTest = async () => {
    setResult("Running load test...");

    setRouteInfo(null);
    setFailoverInfo(null);
    setRouteFromGet(false);

    const res = await axios.post(`${API}/cluster/load-test`, {
      count: Number(loadCount),
    });

    setLoadResult(res.data);
    setResult(JSON.stringify(res.data, null, 2));
    fetchData();
  };

  const nodeUtilization = Object.entries(stats).map(([node, data]) => ({
    node,
    keys: data.keys || 0,
    requests: data.requests || 0,
  }));

  return (
  <>
  <ToastContainer position="top-right" />
  <div className="dashboard-layout">
    <aside className="sidebar">
      <div className="brand">
        <ShieldCheck size={28} />
        <div>
          <h2>CacheX</h2>
          <p>Cluster Monitor</p>
        </div>
      </div>

      <nav>
        <a href="#overview"><LayoutDashboard size={18} /> Overview</a>
        <a href="#nodes"><Server size={18} /> Nodes</a>
        <a href="#operations"><Terminal size={18} /> Operations</a>
        <a href="#metrics"><Activity size={18} /> Metrics</a>
        <a href="#events"><ScrollText size={18} /> Events</a>
      </nav>
    </aside>

    <main className="app">

      <div id="overview" className="hero-header">
  <div>
    <h1>Distributed Cache Cluster Dashboard</h1>
    <p>Real-time monitoring for C++ cache nodes, replication, failover, WAL recovery and cluster metrics.</p>
  </div>
</div>

      <div className="summary-cards">
  <div className="summary-card">
    <h3>Cluster Health</h3>
    <h1 className={
      healthScore >= 80
        ? "health-good"
        : healthScore >= 50
        ? "health-warn"
        : "health-bad"
    }>{healthScore}%</h1>
  </div>

  <div className="summary-card">
    <h3>Total Keys</h3>
    <h1>{totalKeys}</h1>
  </div>

  <div className="summary-card">
    <h3>Total Requests</h3>
    <h1>{totalRequests}</h1>
  </div>

  <div className="summary-card">
    <h3>Hit Rate</h3>
    <h1>{overallHitRate}%</h1>
  </div>

  <div className="summary-card">
    <h3>Recovered</h3>
    <h1>{totalRecovered}</h1>
  </div>
</div>

 <section id="nodes">
  <h2>Node Status</h2>

  <div className="node-grid">
    {Object.entries(nodes).map(([node, status]) => {
      const nodeStats = stats[node] || {};

      return (
        <div className={`node-card ${status === "UP" ? "node-up" : "node-down"}`} key={node}>
          <div className="node-card-header">
            <div>
              <h3>{node}</h3>
              <p>{status === "UP" ? "Healthy" : "Unavailable"}</p>
            </div>

            <span className={`status-pill ${status === "UP" ? "pill-up" : "pill-down"}`}>
              {status}
            </span>
          </div>

          <div className="node-metrics">
            <div>
              <span>Keys</span>
              <b>{nodeStats.keys || 0}</b>
            </div>

            <div>
              <span>Requests</span>
              <b>{nodeStats.requests || 0}</b>
            </div>

            <div>
              <span>Hit Rate</span>
              <b>{nodeStats.hitRate || 0}%</b>
            </div>

            <div>
              <span>Recovered</span>
              <b>{nodeStats.recovered || 0}</b>
            </div>
          </div>

          <div className="node-actions">
            <button className="danger-btn" onClick={() => killNode(node)}>
              Kill
            </button>

            <button className="success-btn" onClick={() => recoverNode(node)}>
              Recover
            </button>
          </div>
        </div>
      );
    })}
  </div>
</section>

  <section id="operations">
  <h2>Cache Operations</h2>

  <div className="operations-panel">
    <div className="operation-card">
      <h3>Key-Value Command</h3>
      <p>Run SET and GET operations against the distributed cache cluster.</p>

      <div className="form-grid">
        <input
          placeholder="Key e.g. user1"
          value={key}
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
          onChange={(e) => setValue(e.target.value)}
        />

        <input
          placeholder="TTL seconds, 0 = no expiry"
          type="number"
          value={ttl}
          onChange={(e) => setTtl(e.target.value)}
        />
      </div>

      <div className="operation-actions">
        <button className="primary-btn" onClick={setCache}>SET</button>
        <button className="secondary-btn" onClick={getCache}>GET</button>
        <button
          className="danger-btn"
          onClick={deleteCache}
        >
          DELETE
        </button>
        <button className="danger-outline-btn" onClick={clearCluster}>
          Clear Cluster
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
          onChange={(e) => setLoadCount(e.target.value)}
        />
      </div>

      <button className="warning-btn" onClick={runLoadTest}>
        Run Load Test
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

        <div>
          <span>Hit Rate</span>
          <b>{loadResult.hitRate}%</b>
        </div>

        <div>
          <span>Duration</span>
          <b>{loadResult.durationMs} ms</b>
        </div>

        <div>
          <span>Throughput</span>
          <b>{loadResult.throughputOpsPerSec} ops/sec</b>
        </div>
      </div>
    </div>
  )}

  {routeInfo && routeFromGet && key && (
  <div className="route-card">
    <h3>Request Routing</h3>

    <div className="route-flow">
      <div className="route-node">
        <span>Key</span>
        <b>{key}</b>
      </div>

      <div className="route-arrow">→</div>

      <div className="route-node primary-route">
        <span>Primary</span>
        <b>{routeInfo.primary}</b>
      </div>

      <div className="route-arrow">→</div>

      <div className="route-node replica-route">
        <span>Replica</span>
        <b>{routeInfo.replica}</b>
      </div>
    </div>
  </div>
)}
{failoverInfo && failoverInfo.source === "REPLICA_FAILOVER" && (
  <div className="failover-card">
    <h3>Failover Visualization</h3>

    <div className="failover-flow">
      <div className="fail-box failed">
        Primary
        <br />
        {failoverInfo.originalPrimary}
      </div>

      <div className="fail-arrow">↓</div>

      <div className="fail-box success">
        Served By
        <br />
        {failoverInfo.servedBy}
      </div>

      <div className="fail-arrow">↓</div>

      <div className="fail-source">
        {failoverInfo.source}
      </div>
    </div>
  </div>
)}
</section>

      <section id="metrics">
  <h2>Cluster Metrics</h2>
        <div className="stats">
          {Object.entries(stats).map(([node, data]) => (
            <div className="stat" key={node}>
              <h3>{node}</h3>

              {data.status === "DOWN" ? (
                <p className="down">DOWN</p>
              ) : (
                <div className="metric-list">
                  <p><span>Keys</span><b>{data.keys}</b></p>
                  <p><span>Hits</span><b>{data.hits}</b></p>
                  <p><span>Misses</span><b>{data.misses}</b></p>
                  <p><span>Evictions</span><b>{data.evictions}</b></p>
                  <p><span>Expired</span><b>{data.expired}</b></p>
                 <p><span>Recovered</span><b>{data.recovered}</b></p>
                  <p><span>Hit Rate</span><b>{data.hitRate}%</b></p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

     <section>
  <h2>Live Cluster Events</h2>

  <div className="events-panel">
    {events.length === 0 ? (
      <p className="empty-events">No events yet.</p>
    ) : (
      events.map((event, index) => (
        <div className="event-card" key={index}>
          <div className="event-time">{event.time}</div>

          <div className={`event-badge badge-${event.type}`}>
            {event.type}
          </div>

          <div className="event-message">{event.message}</div>
        </div>
      ))
    )}
  </div>
</section>

<section className="hotkeys-card">
  <h2>🔥 Top Hot Keys</h2>

  {topKeys.length === 0 ? (
    <p className="empty-events">No hot keys yet. Run some GET requests.</p>
  ) : (
    topKeys.slice(0, 5).map((item, index) => (
      <div className="hotkey-row" key={index}>
        <span>#{index + 1} {item.key}</span>
        <b>{item.hits} hits</b>
      </div>
    ))
  )}
</section>



<div className="chart-grid">
  <section className="chart-card">
    <h2>Requests/sec Trend</h2>
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={history}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="time" />
        <YAxis />
        <Tooltip />
        <Line type="monotone" dataKey="requestsPerSec" />
      </LineChart>
    </ResponsiveContainer>
  </section>

  <section className="chart-card">
    <h2>Hit Rate Trend</h2>
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={history}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="time" />
        <YAxis />
        <Tooltip />
        <Line type="monotone" dataKey="hitRate" />
      </LineChart>
    </ResponsiveContainer>
  </section>
</div>

     <section className="chart-card">
  <h2>Node Utilization</h2>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={nodeUtilization}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="node" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="keys" />
            <Bar dataKey="requests" />
          </BarChart>
        </ResponsiveContainer>
      </section>
       </main>
  </div>
  </>
  );
}

export default App;