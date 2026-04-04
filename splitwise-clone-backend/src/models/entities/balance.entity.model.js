const mongoose = require("mongoose");

const balanceSchema = new mongoose.Schema(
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
      min: [0, "amount must be at least 0"],
    },
    group_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityGroup",
      required: true,
    },
  },
  { timestamps: true }
);

balanceSchema.index(
  { group_id: 1, from_user: 1, to_user: 1 },
  { unique: true }
);

const name = "EntityBalance";
module.exports =
  mongoose.models[name] ||
  mongoose.model(name, balanceSchema, "entity_balances");
