const Notification = require("../models/notification.mongo.model");
const { toOid } = require("../services/expense.service");

function idEq(a, b) {
  return a != null && b != null && String(a) === String(b);
}

/** GET /api/notifications/:userId */
const listNotifications = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!idEq(req.user.id, userId)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
    const uid = toOid(userId);
    if (!uid) {
      return res.status(400).json({ message: "Invalid userId" });
    }
    const filter = { userId: uid };
    const total = await Notification.countDocuments(filter);
    const rows = await Notification.find(filter)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const items = rows.map((r) => ({
      id: r._id,
      userId: r.userId,
      type: r.type,
      targetId: r.targetId,
      message: r.message,
      read: r.read,
      timestamp: r.timestamp,
    }));

    return res.json({
      items,
      total,
      page,
      limit,
      hasMore: page * limit < total,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

/** PATCH /api/notifications/:id/read */
const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const uid = toOid(req.user.id);
    const doc = await Notification.findOneAndUpdate(
      { _id: id, userId: uid },
      { $set: { read: true } },
      { new: true }
    ).lean();

    if (!doc) {
      return res.status(404).json({ message: "Notification not found" });
    }

    return res.json({
      id: doc._id,
      userId: doc.userId,
      type: doc.type,
      targetId: doc.targetId,
      message: doc.message,
      read: doc.read,
      timestamp: doc.timestamp,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

module.exports = {
  listNotifications,
  markNotificationRead,
};
