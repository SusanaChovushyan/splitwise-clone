const mongoose = require("mongoose");

const ACTION_TYPES = [
  "ADD_EXPENSE",
  "EDIT_EXPENSE",
  "DELETE_EXPENSE",
  "SETTLEMENT",
];

const activityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    actionType: {
      type: String,
      enum: ACTION_TYPES,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true,
    },
    /** @deprecated legacy rows */
    action: { type: String },
    /** @deprecated legacy rows */
    expenseId: { type: mongoose.Schema.Types.ObjectId },
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    amount: { type: Number },
    description: { type: String },
  },
  { timestamps: false }
);

activityLogSchema.index({ groupId: 1, timestamp: -1 });

module.exports = mongoose.model(
  "ActivityLog",
  activityLogSchema,
  "activity_logs"
);

module.exports.ACTION_TYPES = ACTION_TYPES;
