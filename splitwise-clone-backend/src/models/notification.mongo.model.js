const mongoose = require("mongoose");

const NOTIFICATION_TYPES = ["NEW_EXPENSE", "DEBT_UPDATE", "SETTLEMENT"];

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: false }
);

notificationSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model(
  "Notification",
  notificationSchema,
  "notifications"
);

module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
