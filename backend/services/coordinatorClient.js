const net = require("net");

function sendCommand(command) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    let settled = false;

    const finish = (err, data) => {
      if (settled) return;
      settled = true;
      client.destroy();

      if (err) reject(err);
      else resolve(data);
    };

    client.setTimeout(3000);

    client.connect(7000, process.env.COORDINATOR_HOST || "127.0.0.1", () => {
      client.write(command);
    });

    client.on("data", (data) => {
      finish(null, data.toString());
    });

    client.on("timeout", () => {
      finish("Coordinator request timed out");
    });

    client.on("error", () => {
      finish("Coordinator server not running");
    });
  });
}

module.exports = { sendCommand };