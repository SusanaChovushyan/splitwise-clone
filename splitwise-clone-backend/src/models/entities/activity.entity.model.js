const mongoose = require("mongoose");

const ACTIVITY_TYPES = [
  "ADD_EXPENSE",
  "EDIT_EXPENSE",
  "DELETE_EXPENSE",
  "SETTLEMENT",
];

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityUser",
      required: true,
    },
    actionType: {
      type: String,
      required: true,
      enum: {
        values: ACTIVITY_TYPES,
        message: "{VALUE} is not a valid actionType",
      },
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    amount: {
      type: Number,
    },
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityGroup",
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const name = "EntityActivity";
module.exports =
  mongoose.models[name] ||
  mongoose.model(name, activitySchema, "entity_activities");

module.exports.ACTIVITY_TYPES = ACTIVITY_TYPES;
