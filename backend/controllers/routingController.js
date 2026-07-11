const { sendCommand } = require("../services/coordinatorClient");
const { isSafeToken } = require("../utils/validators");
const { sendCoordinatorUnavailable } = require("../utils/coordinatorErrors");

async function getRoutingInfo(req, res) {
  const { key } = req.params;

  if (!isSafeToken(key)) {
    return res.status(400).json({
      error: "key must be a non-empty string without spaces",
    });
  }

  let result;

  try {
    result = await sendCommand(`ROUTE ${key}`);
  } catch {
    return sendCoordinatorUnavailable(res);
  }

  res.json(JSON.parse(result));
}

module.exports = {
  getRoutingInfo,
};
