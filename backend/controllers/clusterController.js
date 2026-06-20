const { sendCommand } = require("../services/coordinatorClient");
const { parseStats } = require("../utils/statsParser");
const { addEvent, getEvents } = require("../utils/eventStore");

async function getClusterStats(req, res) {
  const result = await sendCommand("CLUSTER_STATS");
  const raw = JSON.parse(result);

  const parsed = {};

  for (const node in raw) {
    parsed[node] = parseStats(raw[node]);
  }

  res.json(parsed);
}

async function getTopKeys(req, res) {
  try {
    const result = await sendCommand("CLUSTER_TOP_KEYS");
    res.json(JSON.parse(result));
  } catch (err) {
    res.status(500).json({ error: err.toString() });
  }
}

async function getClusterNodes(req, res) {
  const result = await sendCommand("NODES");
  res.json(JSON.parse(result));
}

async function sendClusterCommand(req, res) {
  const { command } = req.body;

  if (typeof command !== "string" || command.trim().length === 0) {
    return res.status(400).json({
      error: "command must be a non-empty string",
    });
  }

  if (command.length > 300) {
    return res.status(400).json({
      error: "command exceeds maximum length of 300 characters",
    });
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
      res.json({
        command: trimmedCommand,
        result: JSON.parse(result),
      });
    } catch {
      res.json({
        command: trimmedCommand,
        result,
      });
    }
  } catch (err) {
    res.status(503).json({
      error: err.toString(),
    });
  }
}

function getClusterEvents(req, res) {
  res.json(getEvents());
}

async function clearCluster(req, res) {
  const result = await sendCommand("CLUSTER_CLEAR");

  addEvent("CLEAR", "Cluster cleared");

  try {
    res.json(JSON.parse(result));
  } catch {
    res.json({ result });
  }
}

async function killNode(req, res) {
  const result = await sendCommand(`KILL ${req.params.node}`);

  addEvent("NODE_DOWN", `${req.params.node} marked DOWN`);

  res.json({ result });
}

async function recoverNode(req, res) {
  const result = await sendCommand(`RECOVER ${req.params.node}`);

  const statsResult = await sendCommand("CLUSTER_STATS");
  const rawStats = JSON.parse(statsResult);
  const nodeStats = parseStats(rawStats[req.params.node]);

  const recoveredCommands = nodeStats.recovered || 0;

  addEvent("NODE_UP", `${req.params.node} marked UP and rejoined the cluster`);

  res.json({
    result,
    recoveredCommands,
  });
}

async function runLoadTest(req, res) {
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
  const hitRate = reads === 0 ? 0 : Math.round((hits / reads) * 100);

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
}

module.exports = {
  getClusterStats,
  getTopKeys,
  getClusterNodes,
  sendClusterCommand,
  getClusterEvents,
  clearCluster,
  killNode,
  recoverNode,
  runLoadTest,
};