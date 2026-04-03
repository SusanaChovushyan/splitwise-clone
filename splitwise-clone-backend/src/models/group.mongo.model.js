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

// CASCADE: deleting a group removes all rows in group_members for that group.
groupSchema.post("findOneAndDelete", async function (doc) {
  if (!doc?._id) return;
  await GroupMember.deleteMany({ groupId: doc._id });
});

module.exports = mongoose.model("Group", groupSchema, "groups");
