const { sendCommand } = require("../services/coordinatorClient");
const { isSafeToken } = require("../utils/validators");

async function getRoutingInfo(req, res) {
  const { key } = req.params;

  if (!isSafeToken(key)) {
    return res.status(400).json({
      error: "key must be a non-empty string without spaces",
    });
  }

  const result = await sendCommand(`ROUTE ${key}`);
  res.json(JSON.parse(result));
}

module.exports = {
  getRoutingInfo,
};