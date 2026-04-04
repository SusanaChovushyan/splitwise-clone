const mongoose = require("mongoose");

/**
 * Table `groups`: one row per expense group.
 * Memberships live in `group_members` (see groupMember.mongo.model.js).
 */
const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

const GroupMember = require("./groupMember.mongo.model");

// CASCADE: memberships, expenses, logs, balances for this group.
groupSchema.post("findOneAndDelete", async function (doc) {
  if (!doc?._id) return;
  await GroupMember.deleteMany({ groupId: doc._id });
  const Expense = require("./expense.mongo.model");
  const ActivityLog = require("./activityLog.mongo.model");
  const GroupBalance = require("./groupBalance.mongo.model");
  const Settlement = require("./settlement.mongo.model");
  await Expense.deleteMany({ groupId: doc._id });
  await ActivityLog.deleteMany({ groupId: doc._id });
  await GroupBalance.deleteMany({ groupId: doc._id });
  await Settlement.deleteMany({ groupId: doc._id });
});

module.exports = mongoose.model("Group", groupSchema, "groups");
