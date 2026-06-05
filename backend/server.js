const express = require("express");
const cors = require("cors");
const { sendCommand } = require("./services/coordinatorClient");

const app = express();

app.use(cors());
app.use(express.json());

const events = [];

function addEvent(type, message) {
  events.unshift({
    time: new Date().toLocaleTimeString(),
    type,
    message,
  });

  if (events.length > 50) events.pop();
}

function parseStats(str) {
  if (str === "DOWN") return { status: "DOWN" };

  const obj = { status: "UP" };

  str.split(" ").forEach((part) => {
    const [key, value] = part.split("=");
    obj[key] = Number(value);
  });

  const hits = obj.hits || 0;
  const misses = obj.misses || 0;
  const total = hits + misses;

  obj.hitRate = total === 0 ? 0 : Math.round((hits / total) * 100);

  return obj;
}

app.get("/", (req, res) => {
  res.send("Distributed Cache API Running");
});

app.post("/cache/set", async (req, res) => {
  const { key, value, ttl = 0 } = req.body;
  const result = await sendCommand(`SET ${key} ${value} ${ttl}`);

  addEvent("SET", `SET ${key} stored with ttl=${ttl}`);

  try {
    res.json(JSON.parse(result));
  } catch {
    res.json({ result });
  }
});

app.get("/cache/get/:key", async (req, res) => {
  const result = await sendCommand(`GET ${req.params.key}`);

  try {
    const parsed = JSON.parse(result);

    if (parsed.source === "REPLICA_FAILOVER") {
      addEvent(
        "FAILOVER",
        `${req.params.key}: ${parsed.originalPrimary} failed, served by ${parsed.servedBy}`
      );
    } else if (parsed.source === "PRIMARY") {
      addEvent("GET", `${req.params.key} served by primary ${parsed.servedBy}`);
    } else if (parsed.source === "REPLICA") {
      addEvent("GET", `${req.params.key} served by replica ${parsed.servedBy}`);
    } else if (parsed.source === "MISS") {
      addEvent("MISS", `${req.params.key} not found`);
    } else {
      addEvent("GET", `GET ${req.params.key}`);
    }

    res.json(parsed);
  } catch {
    addEvent("GET", `GET ${req.params.key}`);
    res.json({ value: result });
  }
});

app.delete("/cache/delete/:key", async (req, res) => {
  const result = await sendCommand(`DEL ${req.params.key}`);
  addEvent("DEL", `DEL ${req.params.key}`);

  try {
    res.json(JSON.parse(result));
  } catch {
    res.json({ result });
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

app.get("/routing/:key", async (req, res) => {
  const result = await sendCommand(`ROUTE ${req.params.key}`);
  res.json(JSON.parse(result));
});

app.get("/cluster/events", (req, res) => {
  res.json(events);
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