const net = require("net");

const COORDINATOR_PORT = 7000;
const COORDINATOR_HOST = process.env.COORDINATOR_HOST || "127.0.0.1";
const MESSAGE_DELIMITER = "\n";

let client = null;
let requestQueue = [];
let isConnecting = false;
let receiveBuffer = "";

/**
 * Resolves the next in-flight request with a complete coordinator response.
 */
function deliverResponse(message) {
  if (requestQueue.length === 0) {
    console.warn(
      "[TCP Pool] Received unexpected response with no pending request:",
      message.slice(0, 120)
    );
    return;
  }

  const currentRequest = requestQueue.shift();
  currentRequest.resolve(message);
  processQueue();
}

/**
 * Accumulates raw TCP chunks and extracts newline-delimited frames.
 */
function processIncomingData(chunk) {
  receiveBuffer += chunk.toString();

  let delimiterIndex = receiveBuffer.indexOf(MESSAGE_DELIMITER);
  while (delimiterIndex !== -1) {
    const message = receiveBuffer.slice(0, delimiterIndex).trim();
    receiveBuffer = receiveBuffer.slice(delimiterIndex + MESSAGE_DELIMITER.length);

    if (message) {
      deliverResponse(message);
    }

    delimiterIndex = receiveBuffer.indexOf(MESSAGE_DELIMITER);
  }
}

/**
 * Initializes and establishes the persistent connection to the C++ coordinator.
 */
function establishConnection() {
  if (client || isConnecting) return;

  isConnecting = true;
  console.log(
    `[TCP Pool] Connecting to C++ Coordinator at ${COORDINATOR_HOST}:${COORDINATOR_PORT}...`
  );

  const socket = new net.Socket();
  socket.setTimeout(5000);

  socket.connect(COORDINATOR_PORT, COORDINATOR_HOST, () => {
    console.log("[TCP Pool] Successfully connected and holding persistent channel.");
    client = socket;
    isConnecting = false;

    processQueue();
  });

  socket.on("data", (data) => {
    processIncomingData(data);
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
    receiveBuffer = "";
    client = null;
    isConnecting = false;
    setTimeout(establishConnection, 2000);
  });
}

/**
 * Rejects every queued request when the coordinator channel fails.
 */
function handleSocketFailure(errorMessage) {
  receiveBuffer = "";
  const error = new Error(errorMessage);

  while (requestQueue.length > 0) {
    const task = requestQueue.shift();
    task.reject(error);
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
    client.write(`${nextTask.command}${MESSAGE_DELIMITER}`);
  }
}

/**
 * Multiplexed command pipeline interface.
 */
function sendCommand(command) {
  return new Promise((resolve, reject) => {
    requestQueue.push({
      command,
      resolve,
      reject,
      isSent: false,
      timestamp: Date.now(),
    });

    if (!client) {
      establishConnection();
    } else {
      processQueue();
    }
  });
}

establishConnection();

module.exports = { sendCommand };
