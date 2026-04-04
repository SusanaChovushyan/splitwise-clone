const Expense = require("../models/expense.mongo.model");
const { toOid } = require("./expense.service");
const { equalSplitAmounts } = require("./balance.service");

function buildParticipantsWithAmounts(expense) {
  const participants = expense.participants || [];
  const splits = expense.splits || [];
  const amount = Number(expense.amount);
  const splitType = expense.splitType;

  const byUser = {};
  for (const s of splits) {
    const uid = s.userId?.toString?.() ?? String(s.userId);
    byUser[uid] = (byUser[uid] || 0) + Number(s.amount);
  }

  return participants.map((p) => {
    const uid = p._id?.toString?.() ?? p.toString?.() ?? String(p);
    let share = byUser[uid];
    if (share === undefined) {
      if (splitType === "equal" && participants.length > 0) {
        const shares = equalSplitAmounts(amount, participants.length);
        const idx = participants.findIndex(
          (x) => (x._id ?? x).toString() === uid
        );
        share = idx >= 0 ? shares[idx] : 0;
      } else {
        share = 0;
      }
    }
    return {
      userId: p._id ?? p,
      amount: Math.round(share * 100) / 100,
      email: p.email ?? "",
      name: p.name ?? "",
    };
  });
}

function mapExpenseRow(row) {
  const { participants: _pop, ...rest } = row;
  return {
    ...rest,
    participants: buildParticipantsWithAmounts(row),
  };
}

/**
 * @param {string} groupId
 * @param {{ full?: boolean, page?: number, limit?: number, sort?: 'date' | 'createdAt', order?: 'desc' | 'asc' }} opts
 */
async function listExpensesForGroup(groupId, opts = {}) {
  const gid = toOid(groupId);
  const sortField = opts.sort === "createdAt" ? "createdAt" : "date";
  const order = opts.order === "asc" ? 1 : -1;
  const filter = { groupId: gid };

  const buildFind = () =>
    Expense.find(filter)
      .sort({ [sortField]: order })
      .populate("paidBy", "email name")
      .populate("participants", "email name")
      .populate("createdBy", "email name");

  if (opts.full) {
    const rows = await buildFind().lean();
    const expenses = rows.map(mapExpenseRow);
    const n = expenses.length;
    return {
      expenses,
      total: n,
      page: 1,
      limit: n,
      hasMore: false,
    };
  }

  const page = Math.max(1, parseInt(opts.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(opts.limit, 10) || 50));
  const total = await Expense.countDocuments(filter);
  const rows = await buildFind()
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  const expenses = rows.map(mapExpenseRow);

  return {
    expenses,
    total,
    page,
    limit,
    hasMore: page * limit < total,
  };
}

module.exports = {
  listExpensesForGroup,
  buildParticipantsWithAmounts,
};
