const { sendCommand } = require("../services/coordinatorClient");
const { isSafeToken } = require("../utils/validators");
const { addEvent } = require("../utils/eventStore");
const { sendCoordinatorUnavailable } = require("../utils/coordinatorErrors");

let failoversTotalRef = null;

function setFailoverCounter(ref) {
  failoversTotalRef = ref;
}

async function setCache(req, res) {
  const { key, value, ttl = 0 } = req.body;

  if (!isSafeToken(key) || !isSafeToken(value)) {
    return res.status(400).json({
      error: "key and value must be non-empty strings without spaces",
    });
  }

  let result;

  try {
    result = await sendCommand(`SET ${key} ${value} ${ttl}`);
  } catch {
    return sendCoordinatorUnavailable(res);
  }

  addEvent("SET", `SET ${key} stored with ttl=${ttl}`);

  try {
    res.json(JSON.parse(result));
  } catch {
    res.json({ result });
  }
}

async function getCache(req, res) {
  const { key } = req.params;

  if (!isSafeToken(key)) {
    return res.status(400).json({
      error: "key must be a non-empty string without spaces",
    });
  }

  let result;

  try {
    result = await sendCommand(`GET ${key}`);
  } catch {
    return sendCoordinatorUnavailable(res);
  }

  try {
    const parsed = JSON.parse(result);

    if (parsed.source === "REPLICA_FAILOVER") {
      if (failoversTotalRef) {
        failoversTotalRef.increment();
      }

      addEvent(
        "FAILOVER",
        `${key}: ${parsed.originalPrimary} failed, served by ${parsed.servedBy}`
      );
    } else if (parsed.source === "PRIMARY") {
      addEvent("GET", `${key} served by primary ${parsed.servedBy}`);
    } else if (parsed.source === "REPLICA") {
      addEvent("GET", `${key} served by replica ${parsed.servedBy}`);
    } else if (parsed.source === "MISS") {
      addEvent("MISS", `${key} not found`);
    } else {
      addEvent("GET", `GET ${key}`);
    }

    res.json(parsed);
  } catch {
    addEvent("GET", `GET ${key}`);
    res.json({ value: result });
  }
}

async function deleteCache(req, res) {
  const { key } = req.params;

  if (!isSafeToken(key)) {
    return res.status(400).json({
      error: "key must be a non-empty string without spaces",
    });
  }

  let result;

  try {
    result = await sendCommand(`DEL ${key}`);
  } catch {
    return sendCoordinatorUnavailable(res);
  }

  addEvent("DEL", `DEL ${key}`);

  try {
    res.json(JSON.parse(result));
  } catch {
    res.json({ result });
  }
}

module.exports = {
  setCache,
  getCache,
  deleteCache,
  setFailoverCounter,
};
