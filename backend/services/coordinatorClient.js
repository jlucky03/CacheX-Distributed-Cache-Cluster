const net = require("net");

function sendCommand(command) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();

    client.connect(7000,  process.env.COORDINATOR_HOST || "127.0.0.1", () => {
      client.write(command);
    });

    client.on("data", (data) => {
      resolve(data.toString());
      client.destroy();
    });

    client.on("error", () => {
      reject("Coordinator server not running");
    });
  });
}

module.exports = { sendCommand };