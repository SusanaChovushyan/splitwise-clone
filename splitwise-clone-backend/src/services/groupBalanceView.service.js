const Expense = require("../models/expense.mongo.model");
const GroupBalance = require("../models/groupBalance.mongo.model");
const Settlement = require("../models/settlement.mongo.model");
const User = require("../models/user.mongo.model");
const { toOid } = require("./expense.service");
const {
  calculateRawBalances,
  calculateNetBalances,
  simplifyDebts,
} = require("./balanceService");

function normId(id) {
  if (id == null) return "";
  return id.toString ? id.toString() : String(id);
}

function toCents(n) {
  return Math.round(Number(n) * 100);
}

function fromCents(c) {
  return Math.round(c) / 100;
}

/** Expense-only net edges minus recorded settlements per directed pair (for UI vs GroupBalance). */
function applySettlementsToNetEdges(netEdges, settlementRows) {
  const centsMap = new Map();
  for (const e of netEdges) {
    const k = `${normId(e.from)}\0${normId(e.to)}`;
    centsMap.set(k, (centsMap.get(k) || 0) + toCents(e.amount));
  }
  for (const s of settlementRows) {
    const f = normId(s.fromUser);
    const t = normId(s.toUser);
    const k = `${f}\0${t}`;
    const prev = centsMap.get(k) || 0;
    centsMap.set(k, Math.max(0, prev - toCents(s.amount)));
  }
  const out = [];
  for (const [k, c] of centsMap) {
    if (c <= 0) continue;
    const [from, to] = k.split("\0");
    out.push({ from, to, amount: fromCents(c) });
  }
  return out;
}

function normalizeExpenseForBalance(exp) {
  return {
    amount: exp.amount,
    paidBy: exp.paidBy,
    participants: exp.participants || [],
    splitType: exp.splitType,
    splits: exp.splits || [],
  };
}

/**
 * @param {string|import("mongoose").Types.ObjectId} groupId
 * @returns {Promise<{ balances: object[], rawBalances: object[], netBalances: object[], simplifiedDebts: object[] }>}
 */
async function buildGroupBalanceView(groupId) {
  const gid = toOid(groupId);
  const expenseRows = await Expense.find({ groupId: gid }).lean();
  const forCalc = expenseRows.map(normalizeExpenseForBalance);
  const rawBalances = calculateRawBalances(forCalc);
  const netFromExpenses = calculateNetBalances(rawBalances);
  const settlementRows = await Settlement.find({ groupId: gid })
    .select("fromUser toUser amount")
    .lean();
  const netBalances = applySettlementsToNetEdges(netFromExpenses, settlementRows);
  const simplifiedDebts = simplifyDebts(netBalances);

  const rows = await GroupBalance.find({ groupId: gid }).lean();
  const userIds = rows.map((r) => r.userId);
  const users = await User.find({ _id: { $in: userIds } })
    .select("email name")
    .lean();
  const byId = Object.fromEntries(users.map((u) => [u._id.toString(), u]));
  const balances = rows
    .map((r) => ({
      userId: r.userId,
      email: byId[r.userId.toString()]?.email ?? "",
      name: byId[r.userId.toString()]?.name ?? "",
      balance: r.balance,
    }))
    .filter((b) => Math.abs(Number(b.balance)) >= 1e-6);

  const rawFiltered = rawBalances.filter(
    (e) => Math.abs(Number(e.amount)) >= 1e-6
  );
  const netFiltered = netBalances.filter(
    (e) => Math.abs(Number(e.amount)) >= 1e-6
  );
  const simpFiltered = simplifiedDebts.filter(
    (e) => Math.abs(Number(e.amount)) >= 1e-6
  );

  return {
    balances,
    rawBalances: rawFiltered,
    netBalances: netFiltered,
    simplifiedDebts: simpFiltered,
  };
}

module.exports = {
  buildGroupBalanceView,
  normalizeExpenseForBalance,
};
