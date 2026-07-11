function sendCoordinatorUnavailable(res) {
  return res.status(503).json({
    status: "error",
    message: "Distributed storage engine currently unreachable",
  });
}

module.exports = {
  sendCoordinatorUnavailable,
};
