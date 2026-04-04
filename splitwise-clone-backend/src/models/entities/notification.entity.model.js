const mongoose = require("mongoose");

const NOTIFICATION_TYPES = ["NEW_EXPENSE", "DEBT_UPDATE", "SETTLEMENT"];

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityUser",
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: {
        values: NOTIFICATION_TYPES,
        message: "{VALUE} is not a valid notification type",
      },
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const name = "EntityNotification";
module.exports =
  mongoose.models[name] ||
  mongoose.model(name, notificationSchema, "entity_notifications");

module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
