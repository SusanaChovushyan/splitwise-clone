const mongoose = require("mongoose");

/**
 * Junction collection `group_members`: many-to-many between users and groups.
 * Foreign keys: groupId → groups._id, userId → users._id
 * Enforced via refs + unique compound index (equivalent to SQL composite FK row).
 */
const groupMemberSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: ["active", "left"],
      default: "active",
      index: true,
    },
  },
  { timestamps: true }
);

groupMemberSchema.index({ groupId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model("GroupMember", groupMemberSchema, "group_members");
