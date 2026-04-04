const mongoose = require("mongoose");
const GroupBalance = require("../models/groupBalance.mongo.model");

function toIdStr(id) {
  if (id == null) return "";
  return id.toString ? id.toString() : String(id);
}

/**
 * Split `amount` (currency units) equally across `n` participants in cents.
 * Returns array of amounts (same length as n) that sum to `amount`.
 */
function equalSplitAmounts(amount, n) {
  if (n <= 0) return [];
  const cents = Math.round(Number(amount) * 100);
  const base = Math.floor(cents / n);
  const rem = cents - base * n;
  const out = [];
  for (let i = 0; i < n; i += 1) {
    out.push((base + (i < rem ? 1 : 0)) / 100);
  }
  return out;
}

/**
 * Net balance deltas from one expense (positive = that user gains in the group ledger).
 * paidBy is credited the full payment; each participant is debited their share.
 */
function calculateBalances(expense) {
  const amount = Number(expense.amount);
  const paidBy = toIdStr(expense.paidBy);
  const participants = (expense.participants || []).map(toIdStr);
  const { splitType } = expense;
  const splits = expense.splits || [];

  const deltas = {};

  const add = (uid, v) => {
    if (!uid) return;
    const k = toIdStr(uid);
    deltas[k] = (deltas[k] || 0) + v;
  };

  add(paidBy, amount);

  if (splits.length > 0) {
    for (const s of splits) {
      add(toIdStr(s.userId), -Number(s.amount));
    }
  } else if (splitType === "equal" && participants.length > 0) {
    const shares = equalSplitAmounts(amount, participants.length);
    participants.forEach((pid, i) => add(pid, -shares[i]));
  } else if (splitType === "custom") {
    const byUser = {};
    for (const s of splits) {
      const uid = toIdStr(s.userId);
      byUser[uid] = (byUser[uid] || 0) + Number(s.amount);
    }
    for (const pid of participants) {
      add(pid, -(byUser[pid] || 0));
    }
  }

  return deltas;
}

function negateDeltas(deltas) {
  const out = {};
  for (const k of Object.keys(deltas)) {
    out[k] = -deltas[k];
  }
  return out;
}

async function applyDeltasToGroupBalances(groupId, deltas) {
  const gid = toIdStr(groupId);
  for (const [userIdStr, delta] of Object.entries(deltas)) {
    if (!delta || Math.abs(delta) < 1e-9) continue;
    await GroupBalance.findOneAndUpdate(
      {
        groupId: new mongoose.Types.ObjectId(gid),
        userId: new mongoose.Types.ObjectId(userIdStr),
      },
      { $inc: { balance: delta } },
      { upsert: true, new: true }
    );
  }
}

module.exports = {
  calculateBalances,
  negateDeltas,
  applyDeltasToGroupBalances,
  equalSplitAmounts,
};
