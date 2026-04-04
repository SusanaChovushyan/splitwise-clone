const GroupMember = require("../models/groupMember.mongo.model");
const Settlement = require("../models/settlement.mongo.model");
const ActivityLog = require("../models/activityLog.mongo.model");
const { toOid, assertUsersInGroup } = require("../services/expense.service");
const { buildGroupBalanceView } = require("../services/groupBalanceView.service");
const {
  getOutstandingDirectedDebt,
  updateBalancesAfterSettlement,
  round2,
} = require("../services/settlement.service");
const {
  notifySettlementReceived,
  notifyDebtUpdate,
} = require("../services/notification.service");

function toCents(n) {
  return Math.round(Number(n) * 100);
}

async function assertMember(groupId, userId) {
  const ok = await GroupMember.exists({
    groupId: toOid(groupId),
    userId: toOid(userId),
    status: { $ne: "left" },
  });
  return Boolean(ok);
}

async function assertGroupAccessIncludingLeft(groupId, userId) {
  const ok = await GroupMember.exists({
    groupId: toOid(groupId),
    userId: toOid(userId),
  });
  return Boolean(ok);
}

/** POST /api/settlements — payer records payment; balances updated via updateBalancesAfterSettlement */
const createSettlement = async (req, res) => {
  try {
    const { fromUser, toUser, amount, groupId } = req.body ?? {};
    const actorId = req.user.id;

    const groupIdStr =
      groupId != null && String(groupId).trim() !== ""
        ? String(groupId).trim()
        : "";
    if (!groupIdStr) {
      return res.status(400).json({ message: "groupId is required" });
    }
    if (!fromUser || !toUser) {
      return res.status(400).json({ message: "fromUser and toUser are required" });
    }
    if (String(fromUser) !== String(actorId)) {
      return res.status(403).json({ message: "fromUser must be the authenticated user" });
    }
    if (String(fromUser) === String(toUser)) {
      return res.status(400).json({ message: "fromUser and toUser must differ" });
    }

    const gid = toOid(groupIdStr);
    if (!gid) {
      return res.status(400).json({ message: "Invalid groupId" });
    }

    const amt = Number(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      return res.status(400).json({ message: "amount must be greater than 0" });
    }
    const rounded = round2(amt);
    const wantCents = toCents(rounded);
    if (wantCents <= 0) {
      return res.status(400).json({ message: "amount must be greater than 0" });
    }

    if (!(await assertMember(groupIdStr, actorId))) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    const chk = await assertUsersInGroup(
      groupIdStr,
      [fromUser, toUser],
      GroupMember
    );
    if (!chk.ok) {
      return res.status(400).json({ message: chk.message });
    }

    const outstandingCents = await getOutstandingDirectedDebt(
      groupIdStr,
      fromUser,
      toUser
    );
    if (outstandingCents <= 0) {
      return res.status(400).json({
        message: "No outstanding debt from fromUser to toUser in this group",
      });
    }
    if (wantCents > outstandingCents) {
      return res.status(400).json({
        message: "amount exceeds outstanding debt for this pair",
        outstanding: outstandingCents / 100,
      });
    }

    const settlement = await Settlement.create({
      groupId: gid,
      fromUser: toOid(fromUser),
      toUser: toOid(toUser),
      amount: rounded,
      timestamp: new Date(),
    });

    await updateBalancesAfterSettlement(settlement);

    await ActivityLog.create({
      userId: toOid(actorId),
      actionType: "SETTLEMENT",
      targetId: settlement._id,
      groupId: gid,
      timestamp: new Date(),
      amount: settlement.amount,
      description: `Settlement`,
    });

    await notifySettlementReceived({
      settlement,
      amount: settlement.amount,
    });
    await notifyDebtUpdate({
      groupId: gid,
      actorId,
      targetId: settlement._id,
      verb: "settlement",
      excludeUserIds: [toUser],
    });

    const view = await buildGroupBalanceView(groupIdStr);
    const settlements = await listSettlementsDocs(groupIdStr);

    return res.status(201).json({
      settlement: settlement.toObject(),
      ...view,
      settlements,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

async function listSettlementsDocs(groupId) {
  const gid = toOid(groupId);
  const rows = await Settlement.find({ groupId: gid })
    .sort({ timestamp: -1 })
    .populate("fromUser", "email name")
    .populate("toUser", "email name")
    .lean();
  return rows.map((r) => ({
    id: r._id,
    groupId: r.groupId,
    fromUser: r.fromUser?._id ?? r.fromUser,
    toUser: r.toUser?._id ?? r.toUser,
    fromEmail: r.fromUser?.email ?? "",
    fromName: r.fromUser?.name ?? "",
    toEmail: r.toUser?.email ?? "",
    toName: r.toUser?.name ?? "",
    amount: r.amount,
    timestamp: r.timestamp,
  }));
}

/** GET /api/settlements/:groupId */
const listSettlements = async (req, res) => {
  try {
    const { groupId } = req.params;
    if (!(await assertGroupAccessIncludingLeft(groupId, req.user.id))) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const settlements = await listSettlementsDocs(groupId);
    const view = await buildGroupBalanceView(groupId);
    return res.json({ settlements, ...view });
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

module.exports = {
  createSettlement,
  listSettlements,
};
