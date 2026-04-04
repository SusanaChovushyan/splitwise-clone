const ActivityLog = require("../models/activityLog.mongo.model");
const Expense = require("../models/expense.mongo.model");
const Settlement = require("../models/settlement.mongo.model");
const { toOid } = require("./expense.service");

const SETTLEMENT_ACTION = "SETTLEMENT";

async function resolveTargetMeta(actionType, targetId) {
  if (!actionType || !targetId) {
    return {
      targetKind: "expense",
      targetMissing: true,
      summary: "Unknown",
    };
  }
  const tid = targetId;
  if (actionType === SETTLEMENT_ACTION) {
    const s = await Settlement.findById(tid)
      .select("fromUser toUser amount")
      .populate("fromUser", "email name")
      .populate("toUser", "email name")
      .lean();
    if (!s) {
      return {
        targetKind: "settlement",
        targetMissing: true,
        summary: "Settlement (removed)",
      };
    }
    return {
      targetKind: "settlement",
      targetMissing: false,
      summary: `Settlement`,
      fromUserId: s.fromUser?._id ?? s.fromUser,
      toUserId: s.toUser?._id ?? s.toUser,
      fromName: s.fromUser?.name ?? "",
      toName: s.toUser?.name ?? "",
    };
  }

  const ex = await Expense.findById(tid).select("description amount").lean();
  if (!ex) {
    return {
      targetKind: "expense",
      targetMissing: true,
      summary: "Expense (removed)",
    };
  }
  return {
    targetKind: "expense",
    targetMissing: false,
    summary: ex.description || "Expense",
    expenseAmount: ex.amount,
  };
}

/**
 * @param {string} groupId
 * @param {{ page?: number, limit?: number }} opts
 */
async function listActivityForGroup(groupId, opts = {}) {
  const gid = toOid(groupId);
  const page = Math.max(1, parseInt(opts.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(opts.limit, 10) || 20));

  const filter = { groupId: gid };
  const total = await ActivityLog.countDocuments(filter);
  const rows = await ActivityLog.find(filter)
    .sort({ timestamp: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate("userId", "email name")
    .lean();

  const items = [];
  for (const row of rows) {
    const actionType = row.actionType || row.action;
    const targetId = row.targetId || row.expenseId;
    const meta = await resolveTargetMeta(actionType, targetId);
    items.push({
      id: row._id,
      userId: row.userId?._id ?? row.userId,
      userEmail: row.userId?.email ?? "",
      userName: row.userId?.name ?? "",
      actionType,
      targetId,
      groupId: row.groupId,
      amount: row.amount,
      description: row.description,
      timestamp: row.timestamp,
      ...meta,
    });
  }

  return {
    items,
    total,
    page,
    limit,
    hasMore: page * limit < total,
  };
}

module.exports = {
  listActivityForGroup,
};
