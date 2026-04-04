const router = require("express").Router();
const { authMiddleware } = require("../middleware/auth.middleware");
const { requireMongo } = require("../middleware/mongo.middleware");
const { listActivityByGroup } = require("../controllers/activity.controller");

router.get("/:groupId", authMiddleware, requireMongo, listActivityByGroup);

module.exports = router;
