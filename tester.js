#!/usr/bin/env node

/**
 * CacheX production load tester
 *
 * Fires a mixed read/write workload against the Nginx-proxied cache API
 * using a fixed-size async worker pool (no recursive promise chains).
 *
 * Usage:
 *   node tester.js [--requests 1000] [--concurrency 20]
 */

const crypto = require("crypto");
const axios = require("axios");

const API_BASE = "http://cachex-cluster.duckdns.org/api/cache";

// ---------------------------------------------------------------------------
// CLI argument parsing
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  let requests = 1000;
  let concurrency = 20;

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--requests" && argv[i + 1]) {
      requests = Number.parseInt(argv[++i], 10);
    } else if (arg === "--concurrency" && argv[i + 1]) {
      concurrency = Number.parseInt(argv[++i], 10);
    }
  }

  if (!Number.isFinite(requests) || requests <= 0) {
    throw new Error("--requests must be a positive integer");
  }

  if (!Number.isFinite(concurrency) || concurrency <= 0) {
    throw new Error("--concurrency must be a positive integer");
  }

  return { requests, concurrency };
}

// ---------------------------------------------------------------------------
// Workload planning — 30% writes, 70% reads (shuffled for realism)
// ---------------------------------------------------------------------------

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function buildOperationPlan(totalRequests) {
  const writeCount = Math.round(totalRequests * 0.3);
  const readCount = totalRequests - writeCount;

  const plan = [
    ...Array.from({ length: writeCount }, () => "POST"),
    ...Array.from({ length: readCount }, () => "GET"),
  ];

  return shuffle(plan);
}

function createKey() {
  return `test_key_${crypto.randomUUID().replace(/-/g, "")}`;
}

// ---------------------------------------------------------------------------
// Concurrency pool
//
// Spawns N independent async worker loops. Each worker atomically claims the
// next task index via a shared counter, executes it, and repeats until all
// tasks are consumed. This keeps at most `concurrency` requests in flight
// without deep recursive .then() chains that could stress the V8 call stack.
// ---------------------------------------------------------------------------

async function runWithConcurrencyPool(totalTasks, concurrency, runTask) {
  let nextTaskIndex = 0;

  async function worker() {
    while (true) {
      const taskIndex = nextTaskIndex;
      nextTaskIndex += 1;

      if (taskIndex >= totalTasks) {
        break;
      }

      await runTask(taskIndex);
    }
  }

  const workers = Array.from({ length: concurrency }, () => worker());
  await Promise.all(workers);
}

// ---------------------------------------------------------------------------
// HTTP operations
// ---------------------------------------------------------------------------

async function executeSet(key) {
  return axios.post(
    `${API_BASE}/set`,
    {
      key,
      value: "test_value_string",
    },
    {
      timeout: 30_000,
      validateStatus: () => true,
    }
  );
}

async function executeGet(key) {
  return axios.get(`${API_BASE}/get/${encodeURIComponent(key)}`, {
    timeout: 30_000,
    validateStatus: () => true,
  });
}

function pickExistingKey(keys) {
  if (keys.length === 0) {
    return null;
  }

  return keys[Math.floor(Math.random() * keys.length)];
}

function isFailure(response, error) {
  if (error) {
    return true;
  }

  return !response || response.status === 503 || response.status >= 500;
}

// ---------------------------------------------------------------------------
// Benchmark runner
// ---------------------------------------------------------------------------

async function runBenchmark(requests, concurrency) {
  const operationPlan = buildOperationPlan(requests);
  const keys = [];

  const telemetry = {
    totalRequests: requests,
    concurrency,
    successfulOperations: 0,
    failedOperations: 0,
    writeOperations: 0,
    readOperations: 0,
    latenciesMs: [],
  };

  const startedAt = performance.now();

  await runWithConcurrencyPool(requests, concurrency, async (taskIndex) => {
    const plannedOperation = operationPlan[taskIndex];
    let operation = plannedOperation;
    let key = null;

    // GET traffic must target keys that already exist; fall back to POST if
    // the pool is still empty under concurrent execution.
    if (operation === "GET") {
      key = pickExistingKey(keys);
      if (!key) {
        operation = "POST";
      }
    }

    if (operation === "POST") {
      key = createKey();
    }

    const requestStartedAt = performance.now();
    let response = null;
    let error = null;

    try {
      if (operation === "POST") {
        response = await executeSet(key);
        telemetry.writeOperations += 1;
      } else {
        response = await executeGet(key);
        telemetry.readOperations += 1;
      }
    } catch (err) {
      error = err;
    }

    const latencyMs = performance.now() - requestStartedAt;
    telemetry.latenciesMs.push(latencyMs);

    if (isFailure(response, error)) {
      telemetry.failedOperations += 1;
      return;
    }

    telemetry.successfulOperations += 1;

    if (operation === "POST") {
      keys.push(key);
    }
  });

  const totalDurationMs = performance.now() - startedAt;
  const averageLatencyMs =
    telemetry.latenciesMs.length === 0
      ? 0
      : telemetry.latenciesMs.reduce((sum, value) => sum + value, 0) /
        telemetry.latenciesMs.length;

  return {
    "Total Requests": requests,
    Concurrency: concurrency,
    "Write Ops (POST)": telemetry.writeOperations,
    "Read Ops (GET)": telemetry.readOperations,
    "Successful Operations": telemetry.successfulOperations,
    "503 / Network Failures": telemetry.failedOperations,
    "Total Duration (ms)": Math.round(totalDurationMs),
    "Avg Latency (ms)": Number(averageLatencyMs.toFixed(2)),
    "Throughput (ops/sec)": Number(
      ((requests / totalDurationMs) * 1000).toFixed(2)
    ),
    "Unique Keys Written": keys.length,
  };
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

async function main() {
  const { requests, concurrency } = parseArgs(process.argv);

  console.log("CacheX Benchmark");
  console.log(`Target: ${API_BASE}`);
  console.log(`Requests: ${requests} | Concurrency: ${concurrency}`);
  console.log("Traffic mix: 30% POST / 70% GET\n");

  const results = await runBenchmark(requests, concurrency);

  console.log("\nBenchmark Results");
  console.table(results);
}

main().catch((err) => {
  console.error("Benchmark failed:", err.message);
  process.exit(1);
});
