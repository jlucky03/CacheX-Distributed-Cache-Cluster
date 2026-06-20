const express = require("express");
const {
  setCache,
  getCache,
  deleteCache,
} = require("../controllers/cacheController");

const router = express.Router();

router.post("/set", setCache);
router.get("/get/:key", getCache);
router.delete("/delete/:key", deleteCache);

module.exports = router;