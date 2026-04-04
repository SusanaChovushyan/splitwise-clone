/** @typedef {{ userId: string, amount: number }} SplitRow */

function normId(id) {
  if (id == null) throw new Error("userId is required");
  return String(id).trim();
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function toCents(n) {
  return Math.round(Number(n) * 100);
}

function fromCents(c) {
  return c / 100;
}

/**
 * Divide amount equally among participants (cents, remainder to first users).
 * @param {number} amount
 * @param {string[]} participants user ids
 * @returns {SplitRow[]}
 */
function calculateEqualSplit(amount, participants) {
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new Error("participants must be a non-empty array");
  }
  const ids = participants.map((p) => normId(p));
  const n = ids.length;
  const totalCents = toCents(amount);
  if (totalCents <= 0) {
    throw new Error("amount must be greater than 0");
  }
  const base = Math.floor(totalCents / n);
  const rem = totalCents - base * n;
  return ids.map((userId, i) => ({
    userId,
    amount: fromCents(base + (i < rem ? 1 : 0)),
  }));
}

/**
 * Normalize custom splits to match participant order; fix sub-cent drift on first row.
 * @param {{ userId: unknown, amount: unknown }[]} splits
 * @param {string[]} participants
 * @param {number} totalAmount expected sum
 * @returns {SplitRow[]}
 */
function calculateCustomSplit(splits, participants, totalAmount) {
  if (!Array.isArray(splits) || splits.length === 0) {
    throw new Error("splits array is required for custom split");
  }
  const pIds = participants.map((p) => normId(p));
  const map = new Map();
  for (const s of splits) {
    const uid = normId(s.userId);
    map.set(uid, (map.get(uid) || 0) + Number(s.amount));
  }
  const targetCents = toCents(totalAmount);
  const out = pIds.map((userId) => ({
    userId,
    amount: round2(map.get(userId)),
  }));
  let sumCents = out.reduce((a, r) => a + toCents(r.amount), 0);
  const diff = targetCents - sumCents;
  if (diff !== 0) {
    out[0].amount = round2(fromCents(toCents(out[0].amount) + diff));
  }
  return out;
}

/**
 * @param {{ amount: number, participants: string[], splitType: string, splits?: unknown }} input
 */
function validateSplit(input) {
  const amount = Number(input.amount);
  if (Number.isNaN(amount) || amount <= 0) {
    throw new Error("amount must be greater than 0");
  }
  const participants = input.participants;
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new Error("participants must be a non-empty array");
  }
  const splitType = input.splitType;
  if (splitType !== "equal" && splitType !== "custom") {
    throw new Error('splitType must be "equal" or "custom"');
  }

  const pIds = participants.map((p) => normId(p));
  const uniq = new Set(pIds);
  if (uniq.size !== pIds.length) {
    throw new Error("participants must not contain duplicates");
  }

  if (splitType === "custom") {
    const splits = input.splits;
    if (!Array.isArray(splits) || splits.length === 0) {
      throw new Error("splits array is required for custom splitType");
    }
    const byUser = {};
    for (const s of splits) {
      const uid = normId(s.userId);
      if (!uniq.has(uid)) {
        throw new Error("each split userId must be in participants");
      }
      const a = Number(s.amount);
      if (Number.isNaN(a) || a < 0) {
        throw new Error("split amounts must be non-negative numbers");
      }
      byUser[uid] = (byUser[uid] || 0) + toCents(a);
    }
    for (const p of pIds) {
      if (byUser[p] === undefined) {
        throw new Error("each participant must have a split entry");
      }
    }
    const sumCents = pIds.reduce((acc, pid) => acc + byUser[pid], 0);
    if (sumCents !== toCents(amount)) {
      throw new Error("sum of splits must equal total amount");
    }
  }
}

/**
 * Validate then build normalized split rows for persistence.
 */
function buildNormalizedSplits({ amount, participants, splitType, splits }) {
  validateSplit({ amount, participants, splitType, splits });
  const pIds = participants.map((p) => normId(p));
  if (splitType === "equal") {
    return calculateEqualSplit(amount, pIds);
  }
  return calculateCustomSplit(splits, pIds, amount);
}

module.exports = {
  calculateEqualSplit,
  calculateCustomSplit,
  validateSplit,
  buildNormalizedSplits,
  round2,
};
