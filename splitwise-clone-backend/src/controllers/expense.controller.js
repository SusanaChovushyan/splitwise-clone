const Expense = require("../models/expense.mongo.model");
const Group = require("../models/group.mongo.model");
const GroupMember = require("../models/groupMember.mongo.model");
const ActivityLog = require("../models/activityLog.mongo.model");
const { listExpensesForGroup } = require("../services/expenseHistory.service");
const {
  calculateBalances,
  negateDeltas,
  applyDeltasToGroupBalances,
} = require("../services/balance.service");
const {
  validateExpensePayload,
  assertUsersInGroup,
  toOid,
} = require("../services/expense.service");
/** Notifications: NEW_EXPENSE (participants except actor); DEBT_UPDATE (other members on edit/delete). */
const {
  notifyNewExpense,
  notifyDebtUpdate,
} = require("../services/notification.service");
// Split flow: validateExpensePayload → splitService.buildNormalizedSplits (equal/custom) → Expense.splits + calculateBalances.
// Settlements: POST /api/settlements → settlement.service.updateBalancesAfterSettlement (pairwise debt vs expenses − prior settlements).

function idEq(a, b) {
  if (!a || !b) return false;
  return a.toString() === b.toString();
}

function canModifyExpense(expense, group, actorId) {
  const aid = actorId.toString();
  if (idEq(expense.createdBy, aid)) return true;
  if (group && idEq(group.createdBy, aid)) return true;
  return false;
}

async function ensureGroupMember(groupId, userId) {
  const m = await GroupMember.exists({
    groupId: toOid(groupId),
    userId: toOid(userId),
    status: { $ne: "left" },
  });
  return Boolean(m);
}

/** POST /api/expenses — validates input, normalizes splits via splitService, persists expense, updates balances */
const createExpense = async (req, res) => {
  try {
    const v = validateExpensePayload(req.body, { requireAll: true });
    if (v.errors?.length) {
      return res.status(400).json({ message: "Validation failed", errors: v.errors });
    }
    const {
      groupId,
      amount,
      description,
      paidBy,
      participants,
      splitType,
      splits,
      date,
    } = v.value;

    const actorId = req.user.id;
    const inGroup = await ensureGroupMember(groupId, actorId);
    if (!inGroup) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    const chk = await assertUsersInGroup(
      groupId,
      [paidBy, ...participants],
      GroupMember
    );
    if (!chk.ok) {
      return res.status(400).json({ message: chk.message });
    }

    const expenseDoc = {
      groupId: toOid(groupId),
      amount,
      description,
      paidBy: toOid(paidBy),
      participants: participants.map((p) => toOid(p)),
      splitType,
      splits: splits.map((s) => ({
        userId: toOid(s.userId),
        amount: s.amount,
      })),
      date,
      createdBy: toOid(actorId),
    };

    const deltas = calculateBalances(expenseDoc);
    await applyDeltasToGroupBalances(groupId, deltas);

    const expense = await Expense.create(expenseDoc);

    await ActivityLog.create({
      userId: toOid(actorId),
      actionType: "ADD_EXPENSE",
      targetId: expense._id,
      groupId: expense.groupId,
      timestamp: new Date(),
      amount: expense.amount,
      description: expense.description,
    });

    await notifyNewExpense({ expense, actorId });

    return res.status(201).json(expense.toObject());
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

/** PUT /api/expenses/:id */
const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const expense = await Expense.findById(id);
    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    const group = await Group.findById(expense.groupId).lean();
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const actorId = req.user.id;
    if (!canModifyExpense(expense, group, actorId)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const splitType =
      req.body.splitType !== undefined ? req.body.splitType : expense.splitType;

    let splits;
    if (splitType === "equal") {
      splits = [];
    } else if (req.body.splits !== undefined) {
      splits = req.body.splits;
    } else {
      splits = expense.splits.map((s) => ({
        userId: s.userId.toString(),
        amount: s.amount,
      }));
    }

    const merged = {
      groupId: expense.groupId.toString(),
      amount: req.body.amount !== undefined ? req.body.amount : expense.amount,
      description:
        req.body.description !== undefined
          ? req.body.description
          : expense.description,
      paidBy:
        req.body.paidBy !== undefined
          ? req.body.paidBy
          : expense.paidBy.toString(),
      participants:
        req.body.participants !== undefined
          ? req.body.participants
          : expense.participants.map((p) => p.toString()),
      splitType,
      splits,
      date: req.body.date !== undefined ? req.body.date : expense.date,
    };

    const v = validateExpensePayload(merged, { requireAll: true });

    if (v.errors?.length) {
      return res.status(400).json({ message: "Validation failed", errors: v.errors });
    }

    const {
      amount: nextAmount,
      description: nextDescription,
      paidBy: nextPaidBy,
      participants: nextParticipants,
      splitType: nextSplitType,
      splits: nextSplits,
      date: nextDate,
    } = v.value;

    const chk = await assertUsersInGroup(
      expense.groupId,
      [nextPaidBy, ...nextParticipants],
      GroupMember
    );
    if (!chk.ok) {
      return res.status(400).json({ message: chk.message });
    }

    const oldDeltas = calculateBalances(expense.toObject());
    await applyDeltasToGroupBalances(expense.groupId, negateDeltas(oldDeltas));

    expense.amount = nextAmount;
    expense.description = nextDescription;
    expense.paidBy = toOid(nextPaidBy);
    expense.participants = nextParticipants.map((p) => toOid(p));
    expense.splitType = nextSplitType;
    expense.splits = nextSplits.map((s) => ({
      userId: toOid(s.userId),
      amount: s.amount,
    }));
    expense.date = nextDate;

    const newDeltas = calculateBalances(expense.toObject());
    await applyDeltasToGroupBalances(expense.groupId, newDeltas);

    await expense.save();

    await ActivityLog.create({
      userId: toOid(actorId),
      actionType: "EDIT_EXPENSE",
      targetId: expense._id,
      groupId: expense.groupId,
      timestamp: new Date(),
      amount: expense.amount,
      description: expense.description,
    });

    await notifyDebtUpdate({
      groupId: expense.groupId,
      actorId,
      targetId: expense._id,
      verb: "update",
    });

    return res.json(expense.toObject());
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

/** DELETE /api/expenses/:id */
const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const expense = await Expense.findById(id);
    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    const group = await Group.findById(expense.groupId).lean();
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const actorId = req.user.id;
    if (!canModifyExpense(expense, group, actorId)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const deltas = calculateBalances(expense.toObject());
    await applyDeltasToGroupBalances(expense.groupId, negateDeltas(deltas));

    await ActivityLog.create({
      userId: toOid(actorId),
      actionType: "DELETE_EXPENSE",
      targetId: expense._id,
      groupId: expense.groupId,
      timestamp: new Date(),
      amount: expense.amount,
      description: expense.description,
    });

    const gid = expense.groupId;
    const eid = expense._id;
    await notifyDebtUpdate({
      groupId: gid,
      actorId,
      targetId: eid,
      verb: "delete",
    });

    await Expense.deleteOne({ _id: expense._id });

    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

async function ensureGroupMemberOrPast(groupId, userId) {
  const m = await GroupMember.exists({
    groupId: toOid(groupId),
    userId: toOid(userId),
  });
  return Boolean(m);
}

/** GET /api/expenses/:groupId */
const listExpensesByGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const actorId = req.user.id;
    if (!(await ensureGroupMemberOrPast(groupId, actorId))) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const page = req.query.page != null ? parseInt(req.query.page, 10) : undefined;
    const limit = req.query.limit != null ? parseInt(req.query.limit, 10) : undefined;
    const sort = req.query.sort === "createdAt" ? "createdAt" : "date";
    const order = req.query.order === "asc" ? "asc" : "desc";
    const payload = await listExpensesForGroup(groupId, {
      page,
      limit,
      sort,
      order,
    });
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

module.exports = {
  createExpense,
  updateExpense,
  deleteExpense,
  listExpensesByGroup,
};
