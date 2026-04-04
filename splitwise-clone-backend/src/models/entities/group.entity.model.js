const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "name is required"],
      trim: true,
    },
    members: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "EntityUser",
        },
      ],
      required: true,
      validate: {
        validator(v) {
          return Array.isArray(v) && v.length >= 1;
        },
        message: "at least one member is required",
      },
    },
  },
  { timestamps: true }
);

const name = "EntityGroup";
module.exports =
  mongoose.models[name] ||
  mongoose.model(name, groupSchema, "entity_groups");
