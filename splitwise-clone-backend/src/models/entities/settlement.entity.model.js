const mongoose = require("mongoose");

const settlementSchema = new mongoose.Schema(
  {
    from_user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityUser",
      required: true,
    },
    to_user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityUser",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    group_id: {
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

const name = "EntitySettlement";
module.exports =
  mongoose.models[name] ||
  mongoose.model(name, settlementSchema, "entity_settlements");
