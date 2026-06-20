const express = require("express");
const cors = require("cors");
const { sendCommand } = require("./services/coordinatorClient");
const { isSafeToken } = require("./utils/validators");
const clusterRoutes = require("./routes/clusterRoutes");
const cacheRoutes = require("./routes/cacheRoutes");
const routingRoutes = require("./routes/routingRoutes");
const metricsRoutes = require("./routes/metricsRoutes");
const { setMetricsFailoverCounter } = require("./controllers/metricsController");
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
app.use("/routing", routingRoutes);
app.use("/metrics", metricsRoutes);


let failoversTotal = 0;

setFailoverCounter({
  increment: () => {
    failoversTotal++;
  },
});

setMetricsFailoverCounter({
  getValue: () => failoversTotal,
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

app.listen(3000, "0.0.0.0", () => {
  console.log("API running on http://localhost:3000");
});