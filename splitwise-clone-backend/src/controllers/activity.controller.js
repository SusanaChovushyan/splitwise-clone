const GroupMember = require("../models/groupMember.mongo.model");
const { toOid } = require("../services/expense.service");
const { listActivityForGroup } = require("../services/activity.service");

async function assertMember(groupId, userId) {
  const ok = await GroupMember.exists({
    groupId: toOid(groupId),
    userId: toOid(userId),
  });
  return Boolean(ok);
}

/** GET /api/activity/:groupId */
const listActivityByGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    if (!(await assertMember(groupId, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const page = req.query.page != null ? parseInt(req.query.page, 10) : undefined;
    const limit = req.query.limit != null ? parseInt(req.query.limit, 10) : undefined;
    const payload = await listActivityForGroup(groupId, { page, limit });
    const items = payload.items.map((row) => ({
      ...row,
      action: row.actionType,
      expenseId: row.actionType === "SETTLEMENT" ? undefined : row.targetId,
    }));
    return res.json({ ...payload, items });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

module.exports = {
  listActivityByGroup,
};
