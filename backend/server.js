const express = require("express");
const cors = require("cors");
const { sendCommand } = require("./services/coordinatorClient");
const { isSafeToken } = require("./utils/validators");
const clusterRoutes = require("./routes/clusterRoutes");
const cacheRoutes = require("./routes/cacheRoutes");
const { setFailoverCounter } = require("./controllers/cacheController");
const {
  parseStats,
  aggregateClusterMetrics,
  countActiveNodes,
} = require("./utils/statsParser");
const { formatPrometheusMetrics } = require("./utils/prometheus");
const { addEvent, getEvents } = require("./utils/eventStore");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/cache", cacheRoutes);
app.use("/cluster", clusterRoutes);


let failoversTotal = 0;

setFailoverCounter({
  increment: () => {
    failoversTotal++;
  },
});

app.get("/", (req, res) => {
  res.send("Distributed Cache API Running");
});

app.get("/health", async (req, res) => {
  try {
    await sendCommand("NODES");

    res.json({
      status: "ok",
      backend: "UP",
      coordinator: "UP",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: "degraded",
      backend: "UP",
      coordinator: "DOWN",
      error: err.toString(),
      timestamp: new Date().toISOString(),
    });
  }
});

app.get("/metrics", async (req, res) => {
  const contentType = "text/plain; version=0.0.4; charset=utf-8";
  res.set("Content-Type", contentType);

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
});

app.get("/routing/:key", async (req, res) => {
  if (!isSafeToken(req.params.key)) {
  return res.status(400).json({
    error: "key must be a non-empty string without spaces",
  });
}
  const result = await sendCommand(`ROUTE ${req.params.key}`);
  res.json(JSON.parse(result));
});


app.listen(3000, "0.0.0.0", () => {
  console.log("API running on http://localhost:3000");
});