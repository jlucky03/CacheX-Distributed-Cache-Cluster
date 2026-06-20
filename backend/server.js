const express = require("express");
const cors = require("cors");
const { sendCommand } = require("./services/coordinatorClient");

const cacheRoutes = require("./routes/cacheRoutes");
const clusterRoutes = require("./routes/clusterRoutes");
const routingRoutes = require("./routes/routingRoutes");
const metricsRoutes = require("./routes/metricsRoutes");

const { setFailoverCounter } = require("./controllers/cacheController");
const { setMetricsFailoverCounter } = require("./controllers/metricsController");

const app = express();

app.use(cors());
app.use(express.json());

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

app.use("/cache", cacheRoutes);
app.use("/cluster", clusterRoutes);
app.use("/routing", routingRoutes);
app.use("/metrics", metricsRoutes);

app.listen(3000, "0.0.0.0", () => {
  console.log("API running on http://localhost:3000");
});