const Expense = require("../models/expense.mongo.model");
const GroupBalance = require("../models/groupBalance.mongo.model");
const Settlement = require("../models/settlement.mongo.model");
const { toOid } = require("./expense.service");
const { applyDeltasToGroupBalances } = require("./balance.service");
const {
  calculateRawBalances,
  calculateNetBalances,
} = require("./balanceService");
const { normalizeExpenseForBalance } = require("./groupBalanceView.service");

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function toCents(n) {
  return Math.round(Number(n) * 100);
}

function normId(id) {
  if (id == null) return "";
  return id.toString ? id.toString() : String(id);
}

async function getNetDirectedDebtFromExpenses(groupId) {
  const gid = toOid(groupId);
  const expenses = await Expense.find({ groupId: gid }).lean();
  const forCalc = expenses.map(normalizeExpenseForBalance);
  return calculateNetBalances(calculateRawBalances(forCalc));
}

async function getSettledTotalCents(groupId, fromUserId, toUserId) {
  const gid = toOid(groupId);
  const rows = await Settlement.find({
    groupId: gid,
    fromUser: toOid(fromUserId),
    toUser: toOid(toUserId),
  })
    .select("amount")
    .lean();
  let sum = 0;
  for (const r of rows) {
    sum += toCents(r.amount);
  }
  return sum;
}

/**
 * Outstanding directed debt fromUser → toUser from expenses, minus prior settlements on that pair.
 */
async function getOutstandingDirectedDebt(groupId, fromUserId, toUserId) {
  const net = await getNetDirectedDebtFromExpenses(groupId);
  const f = normId(fromUserId);
  const t = normId(toUserId);
  const edge = net.find((e) => normId(e.from) === f && normId(e.to) === t);
  const debtCents = edge ? toCents(edge.amount) : 0;
  const settledCents = await getSettledTotalCents(groupId, fromUserId, toUserId);
  return Math.max(0, debtCents - settledCents);
}

function settlementBalanceDeltas(fromUserId, toUserId, amount) {
  const f = normId(fromUserId);
  const t = normId(toUserId);
  const a = round2(amount);
  return {
    [f]: a,
    [t]: -a,
  };
}

async function pruneNearZeroBalances(groupId, userIds) {
  const gid = toOid(groupId);
  const ids = [...new Set(userIds.map((u) => normId(u)))];
  for (const uid of ids) {
    const doc = await GroupBalance.findOne({
      groupId: gid,
      userId: toOid(uid),
    }).lean();
    if (doc && Math.abs(Number(doc.balance)) < 1e-9) {
      await GroupBalance.deleteOne({
        groupId: gid,
        userId: toOid(uid),
      });
    }
  }
}

/**
 * Applies group ledger deltas for a payment from fromUser to toUser.
 * Positive group balance = owed to that user overall.
 */
async function updateBalancesAfterSettlement(settlement) {
  const groupId = settlement.groupId;
  const fromUser = settlement.fromUser;
  const toUser = settlement.toUser;
  const amount = Number(settlement.amount);
  const deltas = settlementBalanceDeltas(fromUser, toUser, amount);
  await applyDeltasToGroupBalances(groupId, deltas);
  await pruneNearZeroBalances(groupId, [fromUser, toUser]);
}

module.exports = {
  round2,
  getOutstandingDirectedDebt,
  settlementBalanceDeltas,
  updateBalancesAfterSettlement,
  getNetDirectedDebtFromExpenses,
};
