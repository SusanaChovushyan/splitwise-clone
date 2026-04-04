const mongoose = require("mongoose");

/** Net balance per user within a group (positive = user is owed overall). */
const groupBalanceSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    balance: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  { timestamps: true }
);

groupBalanceSchema.index({ groupId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model(
  "GroupBalance",
  groupBalanceSchema,
  "group_balances"
);
