const net = require("net");

const COORDINATOR_PORT = 7000;
const COORDINATOR_HOST = process.env.COORDINATOR_HOST || "127.0.0.1";

let client = null;
let requestQueue = [];
let isConnecting = false;

/**
 * Initializes and establishes the persistent connection to the C++ coordinator.
 */
function establishConnection() {
  if (client || isConnecting) return;
  
  isConnecting = true;
  console.log(`[TCP Pool] Connecting to C++ Coordinator at ${COORDINATOR_HOST}:${COORDINATOR_PORT}...`);
  
  const socket = new net.Socket();
  socket.setTimeout(5000);

  socket.connect(COORDINATOR_PORT, COORDINATOR_HOST, () => {
    console.log("[TCP Pool] Successfully connected and holding persistent channel.");
    client = socket;
    isConnecting = false;
    
    // Flush any pending backlogged requests immediately
    processQueue();
  });

  socket.on("data", (data) => {
    if (requestQueue.length === 0) return;
    
    // Dequeue the matching pending promise and resolve it
    const currentRequest = requestQueue.shift();
    currentRequest.resolve(data.toString());
    
    // Process next item in line
    processQueue();
  });

  socket.on("timeout", () => {
    console.error("[TCP Pool] Connection idle timeout reached.");
    handleSocketFailure("Request timed out over persistent socket channel");
  });

  socket.on("error", (err) => {
    console.error("[TCP Pool] Socket error encountered:", err.message);
    handleSocketFailure("Coordinator channel dropped or offline");
  });

  socket.on("close", () => {
    console.log("[TCP Pool] Connection closed. Attempting scheduled reconnect...");
    client = null;
    isConnecting = false;
    // Auto-reconnect loop after a brief safe cooldown period
    setTimeout(establishConnection, 2000);
  });
}

/**
 * Safely rejects the current running task if a catastrophic network drop happens.
 */
function handleSocketFailure(errorMessage) {
  if (requestQueue.length > 0) {
    const activeTask = requestQueue.shift();
    activeTask.reject(new Error(errorMessage));
  }
  if (client) {
    client.destroy();
    client = null;
  }
}

/**
 * Iterates and flushes commands down the pipeline sequentially.
 */
function processQueue() {
  if (!client || requestQueue.length === 0) return;
  
  const nextTask = requestQueue[0];
  if (!nextTask.isSent) {
    nextTask.isSent = true;
    client.write(nextTask.command);
  }
}

/**
 * SDE-1 Multiplexed Command Pipeline Interface
 */
function sendCommand(command) {
  return new Promise((resolve, reject) => {
    // Enqueue task metadata
    requestQueue.push({
      command,
      resolve,
      reject,
      isSent: false,
      timestamp: Date.now()
    });

    // Lazy initialization guard
    if (!client) {
      establishConnection();
    } else {
      processQueue();
    }
  });
}

// Initial establish push on boot
establishConnection();

module.exports = { sendCommand };