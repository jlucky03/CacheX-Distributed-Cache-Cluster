const express = require("express");
const {
  getClusterStats,
  getTopKeys,
  getClusterNodes,
  sendClusterCommand,
  getClusterEvents,
  clearCluster,
  killNode,
  recoverNode,
  runLoadTest,
} = require("../controllers/clusterController");

const router = express.Router();

router.get("/stats", getClusterStats);
router.get("/topkeys", getTopKeys);
router.get("/nodes", getClusterNodes);
router.post("/command", sendClusterCommand);
router.get("/events", getClusterEvents);
router.post("/clear", clearCluster);
router.post("/kill/:node", killNode);
router.post("/recover/:node", recoverNode);
router.post("/load-test", runLoadTest);

module.exports = router;