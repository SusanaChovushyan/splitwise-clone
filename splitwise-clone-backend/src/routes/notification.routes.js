const router = require("express").Router();
const { authMiddleware } = require("../middleware/auth.middleware");
const { requireMongo } = require("../middleware/mongo.middleware");
const {
  listNotifications,
  markNotificationRead,
} = require("../controllers/notification.controller");

router.patch("/:id/read", authMiddleware, requireMongo, markNotificationRead);
router.get("/:userId", authMiddleware, requireMongo, listNotifications);

module.exports = router;
