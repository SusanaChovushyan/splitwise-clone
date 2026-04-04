const mongoose = require("mongoose");

const participantSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityUser",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, "amount is required"],
    },
    payer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityUser",
      required: true,
    },
    participants: {
      type: [participantSchema],
      default: [],
    },
    split_type: {
      type: String,
      required: true,
      enum: {
        values: ["equal", "custom"],
        message: "{VALUE} is not a valid split_type",
      },
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    group_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EntityGroup",
      required: true,
    },
  },
  { timestamps: true }
);

const name = "EntityExpense";
module.exports =
  mongoose.models[name] ||
  mongoose.model(name, expenseSchema, "entity_expenses");
