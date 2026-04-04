const mongoose = require("mongoose");
const { buildNormalizedSplits } = require("./splitService");

function toOid(id) {
  if (!id) return null;
  try {
    return new mongoose.Types.ObjectId(id);
  } catch {
    return null;
  }
}

function validateExpensePayload(body, { requireAll = true } = {}) {
  const errors = [];

  const groupId = body.groupId != null ? String(body.groupId).trim() : "";
  if (requireAll && !groupId) errors.push("groupId is required");

  let amount;
  if (body.amount !== undefined && body.amount !== null) {
    amount = Number(body.amount);
    if (Number.isNaN(amount) || amount <= 0) {
      errors.push("amount must be greater than 0");
    }
  } else if (requireAll) {
    errors.push("amount is required");
  }

  const description =
    body.description != null ? String(body.description).trim() : "";

  const paidBy =
    body.paidBy != null ? String(body.paidBy).trim() : "";
  if (requireAll && !paidBy) errors.push("paidBy is required");

  const splitType = body.splitType;
  if (requireAll && (!splitType || !["equal", "custom"].includes(splitType))) {
    errors.push('splitType must be "equal" or "custom"');
  }

  let participants = [];
  if (Array.isArray(body.participants)) {
    participants = body.participants.map((p) => String(p).trim()).filter(Boolean);
  } else if (requireAll) {
    errors.push("participants must be a non-empty array");
  }

  if (requireAll && participants.length === 0) {
    errors.push("participants must include at least one user");
  }

  let date = new Date();
  if (body.date !== undefined && body.date !== null) {
    const d = new Date(body.date);
    if (Number.isNaN(d.getTime())) errors.push("date is invalid");
    else date = d;
  }

  if (errors.length) return { errors };

  const st = splitType || body.splitType;
  let normalizedSplits = [];
  try {
    normalizedSplits = buildNormalizedSplits({
      amount,
      participants,
      splitType: st,
      splits: body.splits,
    });
  } catch (e) {
    return { errors: [e.message] };
  }

  return {
    value: {
      groupId,
      amount,
      description,
      paidBy,
      participants,
      splitType: st,
      splits: normalizedSplits,
      date,
    },
  };
}

async function assertUsersInGroup(groupId, userIds, GroupMember) {
  const gid = toOid(groupId);
  if (!gid) return { ok: false, message: "Invalid groupId" };

  const unique = [...new Set(userIds.map(String))];
  const members = await GroupMember.find({
    groupId: gid,
    userId: { $in: unique.map((id) => new mongoose.Types.ObjectId(id)) },
    status: { $ne: "left" },
  })
    .select("userId")
    .lean();

  const found = new Set(members.map((m) => m.userId.toString()));
  const missing = unique.filter((id) => !found.has(id));
  if (missing.length) {
    return {
      ok: false,
      message: "All participants and paidBy must be active members of the group",
      missing,
    };
  }
  return { ok: true };
}

module.exports = {
  validateExpensePayload,
  assertUsersInGroup,
  toOid,
};
