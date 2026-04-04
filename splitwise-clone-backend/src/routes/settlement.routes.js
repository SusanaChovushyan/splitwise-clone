const router = require("express").Router();
const { authMiddleware } = require("../middleware/auth.middleware");
const { requireMongo } = require("../middleware/mongo.middleware");
const {
  createSettlement,
  listSettlements,
} = require("../controllers/settlement.controller");

router.post("/", authMiddleware, requireMongo, createSettlement);
router.get("/:groupId", authMiddleware, requireMongo, listSettlements);

module.exports = router;
