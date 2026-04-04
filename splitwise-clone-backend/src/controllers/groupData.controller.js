const GroupMember = require("../models/groupMember.mongo.model");
const { toOid } = require("../services/expense.service");
const { buildGroupBalanceView } = require("../services/groupBalanceView.service");
const { listExpensesForGroup } = require("../services/expenseHistory.service");
const { listActivityForGroup } = require("../services/activity.service");

/** Any membership (including left) — for read-only group data. */
async function assertMember(groupId, userId) {
  const ok = await GroupMember.exists({
    groupId: toOid(groupId),
    userId: toOid(userId),
  });
  return Boolean(ok);
}

const listExpenses = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    if (!(await assertMember(groupId, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const payload = await listExpensesForGroup(groupId, { full: true });
    return res.json({ expenses: payload.expenses });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

const getBalances = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    if (!(await assertMember(groupId, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const payload = await buildGroupBalanceView(groupId);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

const getActivity = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    if (!(await assertMember(groupId, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const payload = await listActivityForGroup(groupId, { page, limit });
    const items = payload.items.map((row) => ({
      ...row,
      action: row.actionType,
      expenseId:
        row.actionType === "SETTLEMENT" ? undefined : row.targetId,
    }));
    return res.json({
      ...payload,
      items,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

module.exports = {
  listExpenses,
  getBalances,
  getActivity,
};
