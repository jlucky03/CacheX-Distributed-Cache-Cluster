const express = require("express");
const cors = require("cors");
const { sendCommand } = require("./services/coordinatorClient");
const { isSafeToken } = require("./utils/validators");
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

app.get("/cluster/stats", async (req, res) => {
  const result = await sendCommand("CLUSTER_STATS");
  const raw = JSON.parse(result);

  const parsed = {};

  for (const node in raw) {
    parsed[node] = parseStats(raw[node]);
  }

  res.json(parsed);
});

app.get("/cluster/topkeys", async (req, res) => {
  try {
    const result = await sendCommand("CLUSTER_TOP_KEYS");
    res.json(JSON.parse(result));
  } catch (err) {
    res.status(500).json({ error: err.toString() });
  }
});

app.get("/cluster/nodes", async (req, res) => {
  const result = await sendCommand("NODES");
  res.json(JSON.parse(result));
});

app.post("/cluster/command", async (req, res) => {
  const { command } = req.body;

  if (typeof command !== "string" || command.trim().length === 0) {
    return res.status(400).json({ error: "command must be a non-empty string" });
  }

  if (command.length > 300) {
    return res.status(400).json({ error: "command exceeds maximum length of 300 characters" });
  }

  const trimmedCommand = command.trim();
  const allowedCommands = [
  "ADD_NODE",
  "REMOVE_NODE",
  "KILL",
  "RECOVER",
  "ROUTE",
  "CLUSTER_CLEAR",
  "CLUSTER_TOP_KEYS",
];

const commandName = trimmedCommand.split(/\s+/)[0];

if (!allowedCommands.includes(commandName)) {
  return res.status(400).json({
    error: `Unsupported cluster command: ${commandName}`,
  });
}

  try {
    const result = await sendCommand(trimmedCommand);

    if (result.startsWith("NODE_ADDED")) {
      addEvent("NODE_ADDED", result);
    } else if (result.startsWith("NODE_REMOVED")) {
      addEvent("NODE_REMOVED", result);
    }

    try {
      res.json({ command: trimmedCommand, result: JSON.parse(result) });
    } catch {
      res.json({ command: trimmedCommand, result });
    }
  } catch (err) {
    res.status(503).json({ error: err.toString() });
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

app.get("/cluster/events", (req, res) => {
  res.json(getEvents());
});

app.post("/cluster/clear", async (req, res) => {
  const result = await sendCommand("CLUSTER_CLEAR");
  addEvent("CLEAR", "Cluster cleared");

  try {
    res.json(JSON.parse(result));
  } catch {
    res.json({ result });
  }
});

app.post("/cluster/kill/:node", async (req, res) => {
  const result = await sendCommand(`KILL ${req.params.node}`);
  addEvent("NODE_DOWN", `${req.params.node} marked DOWN`);
  res.json({ result });
});

app.post("/cluster/recover/:node", async (req, res) => {
  const result = await sendCommand(`RECOVER ${req.params.node}`);

  const statsResult = await sendCommand("CLUSTER_STATS");
  const rawStats = JSON.parse(statsResult);
  const nodeStats = parseStats(rawStats[req.params.node]);

  const recoveredCommands = nodeStats.recovered || 0;

  addEvent(
    "NODE_UP",
    `${req.params.node} marked UP and rejoined the cluster`
  );

  res.json({
    result,
    recoveredCommands,
  });
});

app.post("/cluster/load-test", async (req, res) => {
  const { count = 100 } = req.body;
  const keysInserted = Number(count);

  let writes = 0;
  let reads = 0;
  let hits = 0;
  let misses = 0;

  const start = Date.now();

  for (let i = 0; i < keysInserted; i++) {
    const key = `load${i}`;
    const value = `value${i}`;

    await sendCommand(`SET ${key} ${value} 0`);
    writes++;

    const getRes = await sendCommand(`GET ${key}`);
    reads++;

    if (getRes && getRes.includes(value)) {
      hits++;
    } else {
      misses++;
    }
  }

  const durationMs = Date.now() - start;
  const totalOperations = writes + reads;
  const hitRate =
    reads === 0 ? 0 : Math.round((hits / reads) * 100);
  const throughputOpsPerSec =
    durationMs === 0
      ? totalOperations
      : Math.round((totalOperations * 1000) / durationMs);

  addEvent("LOAD_TEST", `Load test completed with ${totalOperations} requests`);

  res.json({
    keysInserted,
    writes,
    reads,
    totalOperations,
    hits,
    misses,
    hitRate,
    durationMs,
    throughputOpsPerSec,
  });
});

app.listen(3000, "0.0.0.0", () => {
  console.log("API running on http://localhost:3000");
});