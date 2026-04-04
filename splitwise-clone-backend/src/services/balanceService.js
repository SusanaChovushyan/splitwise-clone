const { equalSplitAmounts } = require("./balance.service");

function normId(id) {
  if (id == null) return "";
  return id.toString ? id.toString() : String(id);
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function toCents(n) {
  return Math.round(Number(n) * 100);
}

function fromCents(c) {
  return round2(c / 100);
}

/**
 * Per-participant owed amounts for one expense (same rules as group ledger).
 * @returns {{ userId: string, amount: number }[]}
 */
function getParticipantShares(expense) {
  const amount = Number(expense.amount);
  const participants = (expense.participants || []).map(normId);
  const splits = expense.splits || [];

  if (splits.length > 0) {
    return splits.map((s) => ({
      userId: normId(s.userId),
      amount: round2(Number(s.amount)),
    }));
  }

  if (expense.splitType === "equal" && participants.length > 0) {
    const shares = equalSplitAmounts(amount, participants.length);
    return participants.map((userId, i) => ({
      userId,
      amount: shares[i],
    }));
  }

  if (expense.splitType === "custom" && participants.length > 0) {
    const byUser = {};
    for (const s of splits) {
      const uid = normId(s.userId);
      byUser[uid] = (byUser[uid] || 0) + Number(s.amount);
    }
    return participants.map((userId) => ({
      userId,
      amount: round2(byUser[userId] || 0),
    }));
  }

  return [];
}

/**
 * Each participant owes their share to the payer → edges { from, to, amount }.
 * @param {Array<{ paidBy: unknown, participants?: unknown[], splits?: unknown[], splitType?: string, amount?: number }>} expenses
 * @returns {{ from: string, to: string, amount: number }[]}
 */
function calculateRawBalances(expenses) {
  if (!Array.isArray(expenses) || expenses.length === 0) return [];

  const merged = new Map();

  for (const exp of expenses) {
    const paidBy = normId(exp.paidBy);
    if (!paidBy) continue;

    const shares = getParticipantShares(exp);
    for (const { userId, amount } of shares) {
      const cents = toCents(amount);
      if (cents <= 0 || userId === paidBy) continue;

      const key = `${userId}\0${paidBy}`;
      merged.set(key, (merged.get(key) || 0) + cents);
    }
  }

  const out = [];
  for (const [key, cents] of merged) {
    if (cents === 0) continue;
    const [from, to] = key.split("\0");
    out.push({ from, to, amount: fromCents(cents) });
  }
  return out;
}

/**
 * Collapse opposite directions per unordered pair; drop zeros.
 * @param {{ from: string, to: string, amount: number }[]} balances
 */
function calculateNetBalances(balances) {
  if (!Array.isArray(balances) || balances.length === 0) return [];

  const pairCents = new Map();

  for (const e of balances) {
    const from = normId(e.from);
    const to = normId(e.to);
    const cents = toCents(e.amount);
    if (from === to || cents === 0) continue;

    const x = from < to ? from : to;
    const y = from < to ? to : from;
    const key = `${x}\0${y}`;
    const delta = from === x ? cents : -cents;
    pairCents.set(key, (pairCents.get(key) || 0) + delta);
  }

  const out = [];
  for (const [key, signed] of pairCents) {
    if (signed === 0) continue;
    const [x, y] = key.split("\0");
    if (signed > 0) {
      out.push({ from: x, to: y, amount: fromCents(signed) });
    } else {
      out.push({ from: y, to: x, amount: fromCents(-signed) });
    }
  }
  return out;
}

/**
 * Greedy min-transaction settlement from net pairwise debts.
 * @param {{ from: string, to: string, amount: number }[]} balances
 */
function simplifyDebts(balances) {
  if (!Array.isArray(balances) || balances.length === 0) return [];

  const netCents = {};

  for (const e of balances) {
    const from = normId(e.from);
    const to = normId(e.to);
    const c = toCents(e.amount);
    if (from === to || c === 0) continue;

    netCents[from] = (netCents[from] || 0) - c;
    netCents[to] = (netCents[to] || 0) + c;
  }

  const debtors = [];
  const creditors = [];

  for (const [id, cents] of Object.entries(netCents)) {
    if (cents < 0) debtors.push({ id, cents: -cents });
    else if (cents > 0) creditors.push({ id, cents });
  }

  debtors.sort((a, b) => b.cents - a.cents);
  creditors.sort((a, b) => b.cents - a.cents);

  const out = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const cr = creditors[j];
    const pay = Math.min(d.cents, cr.cents);
    if (pay > 0) {
      out.push({ from: d.id, to: cr.id, amount: fromCents(pay) });
    }
    d.cents -= pay;
    cr.cents -= pay;
    if (d.cents === 0) i += 1;
    if (cr.cents === 0) j += 1;
  }

  return out;
}

module.exports = {
  calculateRawBalances,
  calculateNetBalances,
  simplifyDebts,
};
