const express = require("express");
const { getRoutingInfo } = require("../controllers/routingController");

const router = express.Router();

router.get("/:key", getRoutingInfo);

module.exports = router;