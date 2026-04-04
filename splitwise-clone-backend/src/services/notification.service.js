const Notification = require("../models/notification.mongo.model");
const GroupMember = require("../models/groupMember.mongo.model");
const { toOid } = require("./expense.service");

function normStr(id) {
  if (id == null) return "";
  return id.toString();
}

async function getGroupMemberUserIdsExcept(groupId, excludeUserId) {
  const rows = await GroupMember.find({
    groupId: toOid(groupId),
    status: { $ne: "left" },
  })
    .select("userId")
    .lean();
  const ex = normStr(excludeUserId);
  return rows
    .map((r) => normStr(r.userId))
    .filter((id) => id && id !== ex);
}

/**
 * @param {{ expense: import('mongoose').Document, actorId: string }} params
 */
async function notifyNewExpense({ expense, actorId }) {
  const desc = String(expense.description || "").trim() || "Expense";
  const amt = Number(expense.amount).toFixed(2);
  const targetId = expense._id;
  const participants = expense.participants || [];
  const actorStr = normStr(actorId);
  const recipients = participants
    .map((p) => normStr(p._id ?? p))
    .filter((uid) => uid && uid !== actorStr);

  const docs = recipients.map((userId) => ({
    userId: toOid(userId),
    type: "NEW_EXPENSE",
    targetId,
    message: `New expense "${desc}" — $${amt}`,
    read: false,
    timestamp: new Date(),
  }));
  if (docs.length) await Notification.insertMany(docs);
}

/**
 * Other group members: balances may have shifted.
 */
async function notifyDebtUpdate({
  groupId,
  actorId,
  targetId,
  verb,
  excludeUserIds = [],
}) {
  let msg;
  if (verb === "delete") {
    msg = "An expense was removed — group balances changed";
  } else if (verb === "settlement") {
    msg = "A settlement was recorded — group balances changed";
  } else {
    msg = "An expense was updated — group balances changed";
  }
  const exclude = new Set(excludeUserIds.map((x) => normStr(x)));
  const userIds = (await getGroupMemberUserIdsExcept(groupId, actorId)).filter(
    (id) => !exclude.has(id)
  );
  const docs = userIds.map((userId) => ({
    userId: toOid(userId),
    type: "DEBT_UPDATE",
    targetId,
    message: msg,
    read: false,
    timestamp: new Date(),
  }));
  if (docs.length) await Notification.insertMany(docs);
}

async function notifySettlementReceived({ settlement, amount }) {
  await Notification.create({
    userId: settlement.toUser,
    type: "SETTLEMENT",
    targetId: settlement._id,
    message: `You received $${Number(amount).toFixed(2)} in a settlement`,
    read: false,
    timestamp: new Date(),
  });
}

module.exports = {
  notifyNewExpense,
  notifyDebtUpdate,
  notifySettlementReceived,
};
